import {makeDemo} from './build-demo.mjs';
export default {
  esbuild:{jsx:'automatic'},build:{assetsInlineLimit:0},
  plugins:[{
    name:'recap-workspace',
    configureServer(server){
      server.middlewares.use('/workspace.js',(_req,res)=>{
        res.setHeader('Content-Type','text/javascript; charset=utf-8');
        res.end(makeDemo());
      });
    },
    generateBundle(){
      if(!this.environment.config.build.ssr)
        this.emitFile({type:'asset',fileName:'workspace.js',source:makeDemo()});
    }
  }]
};
