---
title: SSO 学习笔记（二）：SAML 2.0
description: 用企业账号登录公司内部的报销系统，看看它如何通过 SAML 断言确认我的身份。
date: "2026-12-29"
---

# SSO 学习笔记（二）：SAML 2.0

我刚用企业账号登录了公司邮箱，又打开内部报销系统，点了「使用企业账号登录」。公司的统一登录页一闪而过，页面上就列出了我上个月的报销单。

公司知道我是谁，报销系统是怎么知道的？

## SAML 2.0 认证流程

假设报销系统接入了公司的 SAML 2.0 单点登录服务，双方都配置了签名。

1. 我点「使用企业账号登录」。报销系统生成认证请求并签名，让浏览器把请求转交给公司的统一登录系统。
2. 统一登录系统验证请求签名，检查报销系统的配置。
3. 我登录邮箱时建立的会话还能用，统一登录系统就能认出我。否则，我得输入密码或完成多因素认证（MFA）。
4. 统一登录系统把认证结果写进断言，给响应和断言签名，再向浏览器返回一个表单。
5. 浏览器把表单提交给报销系统。报销系统验签，核对响应是否对应这次请求，再检查受众、接收地址、有效期和重放记录。
6. 报销系统根据断言里的用户标识查找或创建本地账号，检查权限，建立会话并给浏览器设置 Cookie。

## 认证请求和响应里的名词

| 名词 | 含义 |
| --- | --- |
| SP（Service Provider） | 这里的 SP 是报销系统。登录请求由它发起，叫作 SP 发起的登录（SP-initiated）。 |
| IdP（Identity Provider） | 负责认证用户的企业身份提供方，也就是公司的统一登录系统，例如 Keycloak 或 Authentik。 |
| `AuthnRequest` | SP 发给 IdP 的认证请求。 |
| `SAMLResponse` | 浏览器提交给 SP 的表单字段，里面装着 IdP 返回的认证响应。 |
| Assertion（断言） | IdP 在断言里说明它认证了谁，还可以附上用户 ID、用户名等属性。 |
| EntityID | SAML 实体的标识。这里用 SP 的 EntityID 标明断言的受众。 |
| ACS（Assertion Consumer Service） | SP 接收认证响应的端点，浏览器把表单 POST 到这里。 |

## 浏览器把断言交给应用

在[上一篇](./sso.md)的 OIDC 登录流程里，浏览器带回授权码，应用后端再拿它去换令牌。这里用 SAML 2.0 登录，浏览器回到应用时，表单的 `SAMLResponse` 字段里已经有了身份断言。报销系统怎么确认这份断言来自公司，而且是签给自己的？

```mermaid
sequenceDiagram
    autonumber
    actor U as 用户浏览器
    participant SP as 报销系统（SP）
    participant IdP as 公司统一登录系统（IdP）
    U->>SP: 发起企业 SSO
    SP->>SP: 生成并签名 AuthnRequest
    SP-->>U: 重定向到 IdP
    U->>IdP: 转交认证请求
    IdP->>IdP: 用 SP 证书验签并检查应用配置
    alt 已有可复用的 IdP 会话
        IdP->>IdP: 确认当前用户
    else 需要重新认证
        IdP->>U: 要求输入密码或完成 MFA
        U->>IdP: 完成认证
    end
    IdP->>IdP: 签名响应和断言
    IdP-->>U: 返回含 SAMLResponse 的表单
    U->>SP: 将表单 POST 到 ACS
    SP->>SP: 验签并检查请求关联、受众、地址和有效期
    SP->>SP: 映射用户，查找或创建账号
    SP-->>U: 设置应用会话 Cookie
```

### 请求和响应分别由谁签名

图中采用双方都签名的配置。双方各自保管私钥，交换公钥证书。HTTPS 负责传输加密。

- 发起登录时，SP 用自己的私钥签名 `AuthnRequest`，IdP 用预先配置的 SP 公钥证书验签。
- 返回认证结果时，IdP 用自己的私钥签名响应和断言，SP 用从可信 IdP Metadata 获取的证书验签。

### 验签通过后，SP 还要检查什么

| 要确认的事 | SP 检查什么 |
| --- | --- |
| 谁签发的？ | `Issuer` 与配置中信任的 IdP 标识一致。 |
| 回应哪次登录？ | `InResponseTo` 对应本次发出的 `AuthnRequest` 的 ID。 |
| 发给哪个应用？ | 断言里的 `Audience` 包含报销系统的 EntityID。 |
| 应该送到哪里？ | 响应的 `Destination` 和断言中接收方的 `Recipient` 与预期的 ACS 地址匹配。 |
| 现在还能用吗？ | 检查断言的有效期、接收条件和重放记录。 |

我容易把 **EntityID** 和 **ACS** 填反，因为两者看起来都可能是 URL。排查时可以看浏览器实际把表单 POST 到了哪里，这个地址对应 ACS。要查断言允许哪个应用使用，就去看 `Audience` 里的 EntityID。

## 换了邮箱，还能查到以前的报销单吗？

假如公司给我换了邮箱地址，报销系统再用新地址查账号，可能就找不到我原来的记录了。

用 SAML 时，要和企业约定一个稳定、唯一且不会重新分配的标识，例如持久化的 NameID 或专门的员工 ID 属性，并在对应 IdP 的范围内匹配。邮箱和用户名可以用来展示，单凭邮箱相同就合并账号会有误关联的风险。

报销系统根据这个标识找到本地账号，检查权限，再给浏览器发自己的会话 Cookie。之后我点开上个月的报销单，浏览器只需要带上这个 Cookie，无需反复提交断言。

## 参考规范

- [SAML 2.0 Profiles · Web Browser SSO（第 4.1 节）](https://docs.oasis-open.org/security/saml/v2.0/saml-profiles-2.0-os.pdf)
