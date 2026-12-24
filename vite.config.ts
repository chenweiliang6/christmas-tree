/*
 * @Author: waylon.chen waylon.chen@quectel.com
 * @Date: 2026-12-24 11:09:48
 * @LastEditors: waylon.chen waylon.chen@quectel.com
 * @LastEditTime: 2026-12-24 11:11:31
 * @FilePath: \christmas-tree\vite.config.ts
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      // GitHub Pages 项目站点地址为 https://<用户名>.github.io/christmas-tree/
      // 只有生产构建带子路径，本地开发（npm run dev）仍使用根路径
      base: mode === 'production' ? '/christmas-tree/' : '/',
      server: {
        port: 8475,
        host: '0.0.0.0',
      },
      plugins: [react(), tailwindcss()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
