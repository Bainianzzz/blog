---
title: SSO 学习笔记（一）：OAuth 2.0 & OIDC
description: 点一下「使用 Google 登录」，网页跳了两次，我就登录了。网站怎么知道我是谁？拿到用户资料还不够吗？
date: "2026-12-29"
---

# SSO 学习笔记（一）：OAuth 2.0 & OIDC

假设我为了一条报错搜了整整一下午，终于在一个没见过的开发者社区里翻到了原帖。报错信息一字不差，往下一拉，楼主自己回了一句。

> 已解决。

解决办法呢？

我点开回复，正准备问问楼主，网站弹出一个登录框。懒得注册，顺手点了「使用 Google 登录」。选中浏览器里已经登录的 Google 账号，点了继续，页面又跳回了原帖。

这回能打字了。输入框旁边还多了一张熟悉的头像，跟 Gmail 右上角那张一模一样。

等等，我头一回来这个社区，没设过密码，也没传过头像。它怎么就让我登录了？连头像都替我填好了？

这就是单点登录（SSO）的一种常见场景。我们从那张头像说起。

## OAuth 2.0 能帮社区拿到什么？

假设社区有自己的后端，走的是授权码流程，头像和名字则由后端去 Google 的 UserInfo 接口取。先看其中 OAuth 2.0 负责的授权部分。

1. 我在社区点击「使用 Google 登录」。
2. 社区把浏览器重定向到 Google，申请读取我的基本资料。
3. 我选好账号，按提示确认授权。Google 可以复用浏览器里已有的登录会话，省去输密码这一步。
4. 授权通过后，浏览器带着授权码回到社区。
5. 社区后端核对回调参数，用授权码向 Google 换取访问令牌。
6. 社区后端带着访问令牌请求 UserInfo。Google 检查令牌和权限后，返回我的头像 URL 和名字。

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

点完「继续」，看看跳回社区的 URL。里面能找到 `code` 和 `state`，却找不到头像的地址。头像是从哪儿来的？

看图里最后几行。浏览器把授权码交给社区后，还有两趟请求，都由社区后端发出。它先拿 `code` 去换 Access Token，再带着 Access Token 去请求 UserInfo。

这里用的是带 PKCE 的授权码流程。图里的 `code_challenge` 和 `code_verifier` 先放一放，后面再看。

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

头像可以换，名字也可能重复。可 Google 的 UserInfo 里还有个 `sub`，也就是用户标识。我拿它去社区的数据库里查一下，查不到就建个账号，这不就能登录了吗？

这里有个容易忽略的细节。刚才用的 UserInfo 接口、它返回的 `sub`，其实都已经是 OpenID Connect（OIDC）里定义的东西了。

Access Token 是给 UserInfo 接口检查访问权限用的。至于怎么把这次认证的结果交给社区，OAuth 2.0 没有统一规定。

## OIDC：刚才登录的是谁？

再看一遍刚才那次 Google 登录。这次留意第 4 步，社区后端还拿到了另一份令牌。

1. 我点「使用 Google 登录」。社区后端保存这次登录的参数，让浏览器跳转到 Google。请求的 `scope` 是 `openid profile`，其中 `openid` 表示要发起身份认证。
2. Google 确认我的身份和授权范围。如果之前的会话和授权都能复用，我连「继续」都不用再点。
3. 浏览器带着授权码 `code` 和原样返回的 `state` 跳回应用。
4. 社区后端核对 `state`，用授权码换回 Access Token 和 **ID Token**。
5. 应用后端验证 ID Token，找到对应的本地账号，检查权限并建立会话。
6. 应用给浏览器设置会话 Cookie。之后我再访问应用，浏览器就会带上它。

### OIDC 里的角色和凭证

OpenID Connect（OIDC）在 OAuth 2.0 的授权流程上增加了身份认证。应用在 `scope` 中加入 `openid` 来发起认证，需要更多资料时还可以申请 `profile`、`email` 等范围。

- **RP（Relying Party）** 就是社区，也是前面说的 OAuth 客户端。
- **OP（OpenID Provider）** 在这里就是 Google。

| 凭证 | 应用拿它做什么 |
| --- | --- |
| ID Token | 验证后读取身份声明，确定登录用户。 |
| Access Token | 调用资源服务器的 API，例如向 UserInfo 接口补充查询用户资料。 |
| Refresh Token | 向授权服务器申请新的 Access Token。是否签发、如何轮换取决于服务方。 |
| Session Cookie | 浏览器在后续请求中带上它，应用据此找到本地会话。 |

JWT 是一种令牌格式。ID Token 使用 JWT，Access Token 的格式由服务方决定。即使两者都能解码出用户信息，接收方和用途也不同。

### 浏览器里看不到的那次请求

打开浏览器的 Network 面板，能找到回调 URL 里的 `code` 和 `state`，却找不到第 4 步换回来的两个令牌。

看图里「应用后端」和「身份提供方」之间的两根箭头。在这个有后端的 Web 应用里，后端直接向 OP 的令牌端点（Token Endpoint）提交授权码和 `code_verifier`，按配置完成客户端认证。两个令牌也就原路回到了后端。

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

假设我还用同一个 Google 账号登录了一个在线画图工具。Google 签发给画图工具的 ID Token，签名是真的，也没过期。拿给社区用，行吗？

还得看签给了谁。把 JWT 解码成 JSON，就能看到里面的 `aud`（受众）。如果这里只有画图工具的客户端 ID，社区就得拒绝这次登录。

当然，能读出这些字段和能相信它们是两回事。社区会通过预先信任的签发方提供的 Discovery 文档找到公钥集（JWKS）地址，用 OIDC SDK 验证签名。除了受众，还得检查签发方 `iss`、过期时间 `exp` 和这次登录的 `nonce` 等。

如果 ID Token 里的资料已经够用，就可以直接匹配本地账号。如果还调用了 UserInfo，要先确认它返回的 `sub` 与 ID Token 中的 `sub` 一致，再使用补充资料。

### 一次登录里的 state、PKCE 和 nonce

假如我在两个标签页里各点了一次「使用 Google 登录」，先点的那个页面反倒晚一步跳回来。社区怎么知道该拿哪次保存的参数去换令牌？

把浏览器来回跳转的过程省掉，顺着图里的三个编号往下看。在这个例子里，社区给两次登录各生成了一个随机的 `state`。哪个值跟着回调回来，社区就用它找出对应的登录记录。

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

## 万一我改了邮箱呢？

假如同一个 Google 账号的邮箱地址变了，下次再点「使用 Google 登录」，之前那条回复还在我名下吗？

这得看社区拿什么来找我的账号。用邮箱地址查，新地址可能一条记录也匹配不上。用 ID Token 里的 `(iss, sub)` 就能绕开这个问题。只要签发方和它分配给我的用户标识没变，社区就能找到原来的账号。

为什么还要带上签发方 `iss`？因为 `sub` 只在各自的签发方下面唯一。如果社区以后接入了别的身份提供方，两边完全可能分配出相同的 `sub`。

回到那篇帖子。刚才不用再输密码，是因为 Google 还记得我。现在我发完回复，刷新页面，浏览器连 Google 的登录页都没再去过。社区给浏览器发了自己的会话 Cookie，凭它就能认出我。

至于楼主当年到底是怎么解决的，还得等他回我。

## 参考规范

- [Google 登录 · OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect)
- [RFC 6749 · OAuth 2.0 授权码流程](https://www.rfc-editor.org/rfc/rfc6749.html#section-4.1)
- [OpenID Connect Core 1.0 · 授权码流程](https://openid.net/specs/openid-connect-core-1_0.html#CodeFlowAuth)
- [RFC 7636 · PKCE](https://www.rfc-editor.org/rfc/rfc7636.html#section-4)

下一篇：[SSO 学习笔记（二）：SAML 2.0](./sso2.md)
