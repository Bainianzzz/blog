---
title: SSO 学习笔记（一）：OAuth 2.0 & OIDC
description: 从公司邮箱跳到内部社区，为什么不用再输密码？用一次企业单点登录理解 OAuth 2.0 和 OIDC。
date: "2026-12-29"
---

# SSO 学习笔记（一）：OAuth 2.0 & OIDC

早上，我用公司账号登录了邮箱。随后在同一个浏览器里打开公司内部社区，点了「企业登录」。公司的登录页一闪而过，等浏览器跳回社区，右上角已经显示着我的头像和昵称。整个过程没让我再输一次密码。

这就是单点登录（SSO）。我只登录了邮箱，社区怎么知道我是谁？它又是怎么拿到我的头像和昵称的？

## OAuth 2.0 授权流程

先看头像和昵称。假设社区需要调用公司的用户资料 API 才能拿到这两项信息。这里只看这次登录中与授权有关的步骤。

1. 我在社区点击「企业登录」。
2. 社区把浏览器重定向到公司的统一登录页，申请读取我的公开资料。
3. 公司登录系统复用我登录邮箱时建立的会话，确认我的身份。如果还需要我授权，它会问我是否同意社区读取头像和昵称。
4. 授权通过后，浏览器带着授权码回到社区。
5. 社区后端核对回调参数，用授权码向公司登录系统换取访问令牌。
6. 社区后端带着访问令牌调用用户资料 API。API 检查令牌和权限后，返回头像 URL 和昵称，社区把它们填进我的个人资料页。

### 谁在向谁申请权限

| 名词 | 在内部社区登录的例子里 |
| --- | --- |
| 资源所有者 | 我，决定是否允许社区读取我的资料。 |
| 客户端 | 社区应用，代表我向公司登录系统申请访问权限。 |
| 授权服务器 | 公司的登录系统，负责确认我的身份和授权范围，签发授权码和令牌。 |
| 资源服务器 | 提供用户资料的 API，负责验证令牌、检查读取权限。 |
| 授权范围（`scope`） | 客户端申请的权限。假设公司用 `profile.read` 表示读取头像和昵称，手机号就不在这次申请的范围内。 |
| 授权码（`code`） | 客户端用来换取令牌的短期、一次性凭证。 |
| 访问令牌（Access Token） | 客户端调用资源服务器的 API 时出示的凭证。 |

### 授权码和访问令牌分别交给谁

以带 PKCE 的授权码流程为例。浏览器把 `code` 带回社区后，社区后端要发两次请求。第一次向授权服务器换令牌，第二次拿着令牌向用户资料 API 取数据。

```mermaid
sequenceDiagram
    participant B as 浏览器
    participant A as 社区后端
    participant P as 授权服务器
    participant R as 用户资料 API
    B->>A: 点击企业登录
    A-->>B: 重定向到授权页
    B->>P: 请求 profile.read，携带 state 和 code_challenge
    P->>P: 确认用户身份和授权范围
    P-->>B: 重定向到回调地址
    B->>A: 携带 code 和 state
    A->>A: 核对 state
    A->>P: 用 code 和 code_verifier 换令牌，完成客户端认证
    P-->>A: Access Token
    A->>R: 携带 Access Token 请求当前用户的公开资料
    R->>R: 验证令牌并检查读取权限
    R-->>A: 返回头像 URL 和昵称
```

社区能靠头像和昵称确认我是谁吗？昵称可以重名，头像也随时能换。即使接口还返回了账号 ID，OAuth 2.0 本身也没有规定公司登录系统该怎样向社区证明，当前在社区发起登录的人就是这个账号的持有者。

## OIDC 认证流程

回到早上那次登录。社区要确认我是谁，还需要公司登录系统提供身份认证结果。这里用的是 OpenID Connect（OIDC）。

1. 我在社区点了「企业登录」。社区后端保存这次登录的参数，让浏览器跳转到公司的登录页。请求的 `scope` 里包含 `openid`。
2. 公司确认我的身份和授权范围。我登录邮箱时建立的会话还有效，公司的登录页就一闪而过。
3. 浏览器带着授权码 `code` 和原样返回的 `state` 跳回应用。
4. 应用后端核对 `state`，再用授权码换回 ID Token 和 Access Token。
5. 应用后端验证 ID Token，找到对应的本地账号，检查权限并建立会话。
6. 应用给浏览器设置会话 Cookie。之后我再访问应用，浏览器就会带上它。

### OIDC 里的角色和凭证

OpenID Connect（OIDC）在 OAuth 2.0 的授权流程上增加了身份认证。应用在 `scope` 中加入 `openid` 来发起认证，需要更多资料时还可以申请 `profile`、`email` 等范围。

- **RP（Relying Party）** 是我登录的应用，也是 OAuth 客户端。
- **OP（OpenID Provider）** 是提供登录服务的一方，比如 Google。

| 凭证 | 应用拿它做什么 |
| --- | --- |
| ID Token | 验证后读取身份声明，确定登录用户。 |
| Access Token | 调用资源服务器的 API，例如向 UserInfo 接口补充查询用户资料。 |
| Refresh Token | 向授权服务器申请新的 Access Token。是否签发、如何轮换取决于服务方。 |
| Session Cookie | 浏览器在后续请求中带上它，应用据此找到本地会话。 |

JWT 是一种令牌格式。ID Token 使用 JWT，Access Token 的格式由服务方决定。即使两者都能解码出用户信息，接收方和用途也不同。

### 为什么在浏览器里看不到换令牌的请求

以有后端的 Web 应用为例。我在浏览器的 Network 面板里能看到回调 URL 里的 `code` 和 `state`。接下来，应用后端直接向 OP 的令牌端点（Token Endpoint）提交授权码和 `code_verifier`，并按配置完成客户端认证。这次请求不经过浏览器。

```mermaid
sequenceDiagram
    participant B as 浏览器
    participant A as 应用后端
    participant P as 身份提供方（OP）
    B->>A: 点击登录
    A->>A: 保存本次登录参数
    A-->>B: 重定向到授权页
    B->>P: 发起认证请求
    P->>P: 认证用户并确认授权
    P-->>B: 重定向到应用回调地址
    B->>A: 携带 code 和 state
    A->>A: 核对 state
    A->>P: 提交 code 和 code_verifier
    P-->>A: ID Token 和 Access Token
    A->>A: 验证身份、匹配账号并建立会话
    A-->>B: 设置应用的会话 Cookie
```

### 如何验证 ID Token

应用从预先信任的签发方通过 Discovery 找到公钥集（JWKS）地址，用 OIDC SDK 验证 ID Token 的签名，检查签发方 `iss`、受众 `aud`、过期时间 `exp` 和本次登录的 `nonce` 等。只把 JWT 解码成 JSON，任何人都能读到这些字段，应用还得确认这些声明可信。

如果 ID Token 里的资料已经够用，就可以直接匹配本地账号。如果还调用了 UserInfo，要先确认它返回的 `sub` 与 ID Token 中的 `sub` 一致，再使用补充资料。

### state、PKCE 和 nonce 分别在哪一步检查

回调时由应用检查 `state`，换码时由授权服务器检查 PKCE，最后由应用核对 ID Token 里的 `nonce`。下图省略了浏览器转发请求和回调的过程。

```mermaid
sequenceDiagram
    participant A as 应用后端
    participant P as 授权服务器
    Note over A,P: 授权请求和回调经浏览器转发
    A->>A: 生成并保存 state、nonce、code_verifier
    A->>P: state、nonce、code_challenge
    P-->>A: code 和原样返回的 state
    A->>A: ① 比对 state
    A->>P: code 和原始 code_verifier
    P->>P: ② 重新计算并比对 code_challenge
    P-->>A: 返回含 nonce 的 ID Token
    A->>A: ③ 验签并核对 nonce 等声明
    A->>A: 消费本次登录记录，建立会话
```

1. **这次回调属于当前浏览器吗？** 应用发起登录时，把随机的 `state` 和浏览器会话绑定。回调时先核对它，防止有人把自己的登录回调塞进别人的会话，造成登录 CSRF。
2. **截获授权码的人能拿它换令牌吗？** 使用 PKCE 时，应用保留随机的 `code_verifier`，授权请求只发送由它算出的 `code_challenge`。授权服务器把挑战值与授权码绑定，换码时用收到的原始值重新计算并比对。只拿到授权码的人还缺少原始值。
3. **这份身份声明是为本次登录签发的吗？** 应用把预存的 `nonce` 和 ID Token 中受签名保护的 `nonce` 比较。每次登录都生成新值，成功后立即消费对应记录，未完成的记录也要短时过期。这样，即使上一次的 ID Token 还在有效期内，也无法用它完成这一次登录。

任何一项校验失败，应用都要停止登录。

## 回到应用，怎么认出同一个人

假如我的公司邮箱地址变了，第二天再点「企业登录」，社区怎么找到我原来的账号？

应用可以用 ID Token 里的 `(iss, sub)` 查找本地账号。`iss` 标识签发方，`sub` 标识该签发方下的用户。两个签发方可能恰好分配了相同的 `sub`，所以这两个值要一起用。

既然公司已经记住了我，应用为什么还要发一个 Cookie？因为这里有两份会话。只要公司的会话还能复用，我就可以跳过输密码这一步。应用自己的会话则记录了我登录的是哪个本地账号，之后刷新页面就靠它认出我。

## 参考规范

- [RFC 6749 · OAuth 2.0 授权码流程](https://www.rfc-editor.org/rfc/rfc6749.html#section-4.1)
- [OpenID Connect Core 1.0 · 授权码流程](https://openid.net/specs/openid-connect-core-1_0.html#CodeFlowAuth)
- [RFC 7636 · PKCE](https://www.rfc-editor.org/rfc/rfc7636.html#section-4)

下一篇：[SSO 学习笔记（二）：SAML 2.0](./sso2.md)
