---
title: SSO 学习笔记（一）：OAuth 2.0 & OIDC
description: 点一下「使用 Google 登录」，网页跳了两次，我就登录了。网站怎么知道我是谁？拿到用户资料还不够吗？
date: "2026-12-29"
---

# SSO 学习笔记（一）：OAuth 2.0 & OIDC

在一个社区的登录页上，我点了「使用 Google 登录」，选好已登录的 Google 账号并点下「继续」。页面跳回社区时，右上角已经挂上了我的 Google 头像。

我没在社区输过密码，它怎么知道我是谁？我的头像又是从哪儿拿到的？

## OAuth 2.0 能做什么

假设这个社区有自己的后端，采用授权码流程，头像和名字由后端去 Google 的 UserInfo 接口获取。先看 OAuth 2.0 负责的授权部分：

1. 我在社区点下「使用 Google 登录」。
2. 社区把浏览器重定向到 Google，申请读取我的基本资料。
3. 我选好账号并按提示确认授权。Google 可以复用浏览器里已有的登录会话，省去输密码这一步。
4. 授权通过后，浏览器带着授权码回到社区。
5. 社区后端核对回调参数，再拿授权码向 Google 换访问令牌。
6. 社区后端带上访问令牌去请求 UserInfo。Google 校验令牌和权限后，返回我的头像 URL 和名字。

### 这里面都有谁？

| 名词 | 在这个例子里 |
| --- | --- |
| 资源所有者 | 我，决定是否允许社区读取我的资料。 |
| 客户端 | 社区应用，代表我向 Google 申请访问权限。 |
| 授权服务器 | Google 负责确认身份和授权范围、签发授权码和令牌的服务。 |
| 资源服务器 | 提供 UserInfo 接口的 Google 服务，负责验证令牌、检查读取权限。 |
| 授权范围（`scope`） | 社区申请的权限。这里用 `profile` 请求名字、头像等基本资料，不包括手机号。 |
| 授权码（`code`） | 客户端用来换取令牌的短期、一次性凭证。 |
| 访问令牌（Access Token） | 客户端调用资源服务器的 API 时出示的凭证。 |

### 跟着授权码走一趟

点完「继续」跳回社区时，回调 URL 里能找到 `code` 和 `state`，却找不到头像地址。那头像是从哪儿来的？

答案在下面时序图的最后几步。浏览器把授权码交给社区后，社区后端自己又发了两趟请求：先拿 `code` 去换 Access Token，再带上 Access Token 请求 UserInfo。

这里画的是带 PKCE 的授权码流程，图里的 `code_challenge` 和 `code_verifier` 先放一放，后面再展开。

```mermaid
sequenceDiagram
    participant B as 浏览器
    participant A as 社区后端
    participant P as 授权服务器
    participant R as UserInfo
    B->>A: 点击「使用 Google 登录」
    A-->>B: 重定向到授权页
    B->>P: 请求 openid profile，携带 state 和 code_challenge
    P->>P: 确认用户身份和授权范围
    P-->>B: 重定向到回调地址
    B->>A: 携带 code 和 state
    A->>A: 核对 state
    A->>P: 用 code 和 code_verifier 换令牌，完成客户端认证
    P-->>A: Access Token
    A->>R: 携带 Access Token 请求当前用户的基本资料
    R->>R: 验证令牌并检查读取权限
    R-->>A: 返回头像 URL 和名字
```

### 都拿到用户 ID 了，为什么还要 OIDC？

头像随时能换，名字也可能重名，但 Google 的 UserInfo 里还带了一个 `sub`（用户标识）。直接拿它去社区数据库里查，查不到就新建账号，不就能完成登录了吗？

这里其实有个容易忽略的地方：前面用到的 UserInfo 接口，以及它返回的 `sub`，本身就已经是 OpenID Connect（OIDC）定义的内容了。Access Token 只是给 UserInfo 接口检查访问权限用的；至于怎么把这次认证的结果交给社区，OAuth 2.0 并没有统一规定。

## OIDC：刚才登录的是谁？

再把刚才那次 Google 登录完整走一遍，这次留意第 4 步：社区后端换回来的不只是一份令牌。

1. 我点下「使用 Google 登录」，社区后端先保存本次登录的参数，再让浏览器跳到 Google。请求的 `scope` 是 `openid profile`，其中的 `openid` 表示要发起身份认证。
2. Google 确认我的身份和授权范围；如果之前的会话和授权都能复用，我连「继续」都不用再点。
3. 浏览器带着授权码 `code` 和原样返回的 `state` 跳回应用。
4. 社区后端核对 `state`，再用授权码换回 Access Token 和 **ID Token**。
5. 应用后端验证 ID Token，找到对应的本地账号，检查权限后建立会话。
6. 应用给浏览器设置会话 Cookie，之后我再访问时，浏览器就会带上它。

### OIDC 里的角色和凭证

OpenID Connect（OIDC）在 OAuth 2.0 授权流程的基础上补上了身份认证。应用在 `scope` 里加上 `openid` 就能发起认证，需要更多资料时还可以顺带申请 `profile`、`email` 等范围。

- **RP（Relying Party）** 就是社区，也是前面说的 OAuth 客户端。
- **OP（OpenID Provider）** 在这里就是 Google。

| 凭证 | 应用拿它做什么 |
| --- | --- |
| ID Token | 验证后读取身份声明，确定登录用户。 |
| Access Token | 调用资源服务器的 API，例如向 UserInfo 接口补充查询用户资料。 |
| Refresh Token | 向授权服务器申请新的 Access Token。是否签发、如何轮换取决于服务方。 |
| Session Cookie | 浏览器在后续请求中带上它，应用据此找到本地会话。 |

JWT 只是一种令牌格式。ID Token 采用 JWT，Access Token 用什么格式则由服务方决定。就算两者都能解码出用户信息，它们的接收方和用途也不一样。

### 浏览器里看不到的那次请求

打开浏览器的 Network 面板，能看到回调 URL 里带着 `code` 和 `state`，却找不到第 4 步换回来的两个令牌。

原因就在下面时序图里「应用后端」和「身份提供方」直接交互的那两步：对于有后端的 Web 应用，授权码和 `code_verifier` 是由后端直接提交给 OP 的令牌端点（Token Endpoint），并按配置完成客户端认证的，换回来的两个令牌也就直接回到了后端，不会经过浏览器。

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

### 签名是真的，就能登录吗？

假设我用同一个 Google 账号还登了一个在线画图工具。Google 签发给画图工具的那份 ID Token，签名是真的，也没过期，拿它来登社区，行吗？

不行，还得看它是签给谁的。把 JWT 解码成 JSON，里面有个 `aud`（受众）字段；如果这里只写了画图工具的客户端 ID，社区就必须拒绝这次登录。

当然，能解出这些字段，不代表就能直接相信它们。社区需要根据预先信任的签发方，通过它的 Discovery 文档找到公钥集（JWKS）地址，再用 OIDC SDK 验签。除了受众，还要一并检查签发方 `iss`、过期时间 `exp` 和本次登录的 `nonce` 等字段。

校验通过后，如果 ID Token 里的资料已经够用，就可以直接匹配本地账号；要是还调用了 UserInfo，则要先确认它返回的 `sub` 与 ID Token 里的 `sub` 一致，再使用这些补充资料。

### 一次登录里的 state、PKCE 和 nonce

假如我在两个标签页里各点了一次「使用 Google 登录」，先点的那个反倒晚一步跳回来，社区怎么知道该拿哪次保存的参数去换令牌？

下面这张图省去了浏览器来回跳转的过程，重点看标出的三个检查点。在这个场景里，社区会为两次登录各自生成一个随机的 `state`，回调带回哪一个，就按它找到对应的登录记录。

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

1. **这次回调属于当前浏览器吗？** 应用发起登录时会把随机的 `state` 和当前浏览器会话绑定，回调时先核对它，防止有人把自己的登录回调塞进别人的会话，造成登录 CSRF。
2. **截获授权码的人能拿它换令牌吗？** 启用 PKCE 后，应用自己保留随机生成的 `code_verifier`，发授权请求时只带上由它算出来的 `code_challenge`。授权服务器会把挑战值和授权码绑定，等换令牌时再用收到的 `code_verifier` 重新算一遍做比对，光截到授权码、没有原始的 `code_verifier` 是换不出令牌的。
3. **这份身份声明是为本次登录签发的吗？** 应用会拿预存的 `nonce` 和 ID Token 里受签名保护的 `nonce` 比对。每次登录都生成新值，成功后立刻消费掉对应记录，未完成的记录也要在短时间内过期。这样一来，哪怕上一次的 ID Token 还在有效期内，也拿它完成不了这一次登录。

以上任何一项校验失败，应用都必须中止登录。

## 万一我改了邮箱呢？

假如同一个 Google 账号换了邮箱地址，下次再点「使用 Google 登录」，社区还能认出我原来的账号吗？

这取决于社区拿什么去关联账号。如果直接按邮箱查，换了新地址后可能一条记录也匹配不上；改用 ID Token 里的 `(iss, sub)` 就能避开这个问题，只要签发方和它分配给我的用户标识没变，社区就还是能找到原来的账号。

之所以还要带上签发方 `iss`，是因为 `sub` 只在各自签发方内部唯一。如果社区以后接入了别的身份提供方，两边完全可能给出相同的 `sub`。

回到开头的问题：第一次点「使用 Google 登录」能省去输密码这一步，靠的是 Google 自己的登录会话；等登录完成、我再刷新社区页面时，浏览器带着社区发的 Cookie 就能直接找到本地会话，不用再跳去 Google 了。

## 参考规范

- [Google 登录 · OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect)
- [RFC 6749 · OAuth 2.0 授权码流程](https://www.rfc-editor.org/rfc/rfc6749.html#section-4.1)
- [OpenID Connect Core 1.0 · 授权码流程](https://openid.net/specs/openid-connect-core-1_0.html#CodeFlowAuth)
- [RFC 7636 · PKCE](https://www.rfc-editor.org/rfc/rfc7636.html#section-4)

下一篇：[SSO 学习笔记（二）：SAML 2.0](./sso2.md)
