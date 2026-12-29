---
title: SSO 学习笔记（二）：SAML 2.0
description: 跟着浏览器走一遍 SAML 单点登录，看看应用如何验证断言、匹配账号并建立会话。
date: "2026-12-29"
---

# SSO 学习笔记（二）：SAML 2.0

## SAML 2.0 认证流程

1. 我在应用里点了「企业登录」。应用生成认证请求并签名，让浏览器把请求转交给企业身份提供方。
2. 身份提供方验证请求签名，检查应用配置。
3. 如果已有会话可以复用，身份提供方就能确认我是谁。否则，我需要输入密码或完成多因素认证（MFA）。
4. 身份提供方把认证结果写进断言，给响应和断言签名，再向浏览器返回一个表单。
5. 浏览器把表单提交给应用。应用验签，核对响应是否对应这次请求，再检查受众、接收地址、有效期和重放记录。
6. 应用根据断言里的用户标识查找或创建本地账号，检查权限，建立会话并给浏览器设置 Cookie。

## 认证请求和响应里的名词

| 名词 | 含义 |
| --- | --- |
| SP（Service Provider） | 提供业务服务的应用。上面的流程由应用发起，叫作 SP 发起的登录（SP-initiated）。 |
| IdP（Identity Provider） | 负责认证用户的身份提供方，例如 Keycloak 或 Authentik。 |
| `AuthnRequest` | SP 发给 IdP 的认证请求。 |
| `SAMLResponse` | 浏览器提交给 SP 的表单字段，里面装着 IdP 返回的认证响应。 |
| Assertion（断言） | IdP 在断言里说明它认证了谁，还可以附上用户 ID、用户名等属性。 |
| EntityID | SAML 实体的标识。这里用 SP 的 EntityID 标明断言的受众。 |
| ACS（Assertion Consumer Service） | SP 接收认证响应的端点，浏览器把表单 POST 到这里。 |

## 浏览器把断言交给应用

在[上一篇](./sso.md)的 OIDC 登录流程里，浏览器带回授权码，应用后端再拿它去换令牌。这里用 SAML 2.0 登录，浏览器回到应用时，表单的 `SAMLResponse` 字段里已经有了身份断言。应用怎么确认这份断言来自公司，又是签发给自己的？

```mermaid
sequenceDiagram
    autonumber
    actor U as 用户浏览器
    participant SP as 应用（SP）
    participant IdP as 企业身份提供方（IdP）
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
| 发给哪个应用？ | 断言里的 `Audience` 包含该应用的 EntityID。 |
| 应该送到哪里？ | 响应的 `Destination` 和断言中接收方的 `Recipient` 与预期的 ACS 地址匹配。 |
| 现在还能用吗？ | 检查断言的有效期、接收条件和重放记录。 |

我容易把 **EntityID** 和 **ACS** 填反，因为两者看起来都可能是 URL。排查时可以看浏览器实际把表单 POST 到了哪里，这个地址对应 ACS。要查断言允许哪个应用使用，就去看 `Audience` 里的 EntityID。

## 回到应用，怎么认出同一个人

假设一个员工改了邮箱，第二天又点了一次企业登录。要让他回到原来的账号，应用得有一个比邮箱更稳定的关联键。

用 SAML 时，要和企业约定一个稳定、唯一且不会重新分配的标识，例如持久化的 NameID 或专门的员工 ID 属性，并在对应 IdP 的范围内匹配。邮箱和用户名可以用来展示，单凭邮箱相同就合并账号会有误关联的风险。

应用根据这个标识找到本地账号，检查权限，再给浏览器发自己的会话 Cookie。之后我在应用里切换页面，浏览器只需要带上这个 Cookie，无需反复提交断言。

## 参考规范

- [SAML 2.0 Profiles · Web Browser SSO（第 4.1 节）](https://docs.oasis-open.org/security/saml/v2.0/saml-profiles-2.0-os.pdf)
