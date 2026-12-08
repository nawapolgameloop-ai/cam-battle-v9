import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({plugins:[react()],server:{host:'0.0.0.0',port:5173,proxy:{'/ws':{target:'ws://127.0.0.1:8080',ws:true,changeOrigin:false},'/api':{target:'http://127.0.0.1:8080',changeOrigin:false},'/admin':{target:'http://127.0.0.1:8080',changeOrigin:false}}}});
