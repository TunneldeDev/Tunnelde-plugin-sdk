# 可信界面示例

[English](README.en-us.md)

示例提供两条路径：

- `ui/index.mjs` 是可直接安装的纯 ESM 示例。
- `src/` 提供 TypeScript/JSX + Vite 构建示例，将 Shoelace Web Components
  打包进插件，并通过宿主提供的 React 适配组件视图。Shoelace 作为 Web Components 运行，不会导入第二份 React。

需要 Node 22 或更新版本：

```sh
npm install
npm run build
```

构建会生成 `ui/built/index.mjs` 和 `ui/built/index.css`；清单声明将 CSS 注入组件视图。
`check-bundle.mjs` 会输出 JS+CSS 体积，超过当前每插件前端 32 MiB 限额时失败。
打包前请检查生成资源；不得将 React 和 React DOM 打包进去。构建会拒绝遗留的裸 `react` 导入。插件 ESM 运行时不解析包裸 specifier；依赖 React peer 的组件库需要先有宿主兼容的 React 模块桥接才能按此方式打包。

在声明支持 UI SDK 0.1.0 的宿主中本地安装此目录，使用活动栏图标或 F1 打开
**UI example**。请阅读可信代码授权提示：模块共享宿主 JavaScript 上下文及原生桥，
不是沙箱。Shadow DOM 只隔离视图样式，不改变 JavaScript 权限。CSS 会注入当前视图的
Shadow Root。停止插件可移除其视图和命令；如果可信前端导致宿主无响应，可使用受限模式恢复。
构建后的 bundle 会同时注册清单声明的 `hello` 与 `inspect-host` 两个命令，以及组件视图。
