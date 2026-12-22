# Road Trip · 2026-12-22

使用 Node 24，运行 `npm ci` 和 `npm run dev`。默认页面是行车原型，旧版可通过 `/?legacy` 访问。

- 已实现封面、侧拍、车尾追拍和驾驶室之间的双向滚动。点击 Scroll to drive 可直达车内。支持系统减少动态效果设置。
- React 入口在 src/main.tsx，src/drive 下的 timeline.ts 控制进度，render.ts 使用 Canvas 2D 绘制分镜和局部运动，Drive.tsx 管理交互，drive.css 处理横竖屏。
- 目前使用 Road-Trip 中的静态分镜做平移、缩放和叠化，侧拍增加轮毂与路边运动。仍需独立车辆、背景、无字封面和中间帧才能做连续行驶。手机竖屏暂用明信片布局。
- 后视镜、中控和手套箱打开设计预览。项目、个人介绍、PDF、邮箱和日落结尾尚未接入。
- 验证方式为 `node Road-Trip/test.mjs`、`npm run build` 和 Chrome 实测。桌面检查四个机位、逆向回到封面、三个预览的打开与退出，手机尺寸检查封面和一键进入驾驶室。待视觉验收。
