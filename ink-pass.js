import * as T from './vendor/three.module.js?v=d75559dbdc87';
// A single, depth-only silhouette pass. Failure leaves the normal world renderer intact.
export function createInkPass(renderer,scene,camera){
 let rt=null,depth=null,quad=null,inkScene=null,cam=null,texel=null,disabled=false,status='pending',shaderFailed=false,validated=false;
 const previous=renderer.debug.onShaderError;
 const onError=(gl,program,vs,fs)=>{if((gl.getShaderSource(fs)||'').includes('imageD'))shaderFailed=true;else if(previous)previous(gl,program,vs,fs);else console.error('THREE world shader compile error');};
 renderer.debug.onShaderError=onError;
 function release(){if(quad){quad.geometry.dispose();quad.material.dispose();}if(rt)rt.dispose();if(depth)depth.dispose();inkScene?.clear();rt=depth=quad=inkScene=cam=texel=null;}
 function disable(reason='disabled'){disabled=true;status='direct-'+reason;release();if(renderer.debug.onShaderError===onError)renderer.debug.onShaderError=previous;}
 function init(){try{depth=new T.DepthTexture(2,2,T.UnsignedIntType);rt=new T.WebGLRenderTarget(2,2,{depthTexture:depth,samples:0,colorSpace:T.SRGBColorSpace});rt.texture.colorSpace=T.SRGBColorSpace;texel=new T.Vector2();
 quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{imageC:{value:rt.texture},imageD:{value:depth},texel:{value:texel}},vertexShader:'varying vec2 vUV;void main(){vUV=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D imageC,imageD;
 uniform vec2 texel;varying vec2 vUV;
 void main(){vec3 c=texture2D(imageC,vUV).rgb;float z=texture2D(imageD,vUV).r;vec2 dx=vec2(texel.x,0.),dy=vec2(0.,texel.y);
 vec4 others=vec4(texture2D(imageD,vUV-dx).r,texture2D(imageD,vUV+dx).r,texture2D(imageD,vUV-dy).r,texture2D(imageD,vUV+dy).r);
 vec4 delta=others-z;float edge=max(max(delta.x,delta.y),max(delta.z,delta.w));float ink=smoothstep(.0016,.004,edge);
 vec3 outColor=mix(c,c*.09+vec3(.004,.003,.008),ink*.88);gl_FragColor=vec4(outColor,1.);
 #include <colorspace_fragment>
 }`,depthWrite:false,depthTest:false}));quad.frustumCulled=false;inkScene=new T.Scene();cam=new T.Camera();inkScene.add(quad);return true;
 }catch{disable('unsupported');return false;}}
 function render(){if(disabled)return false;const gl=renderer.getContext();if(gl.isContextLost()){disable('context');return false;}try{if(!rt&&!init())return false;const canvas=renderer.domElement,bw=canvas.width,bh=canvas.height;if(rt.width!==bw||rt.height!==bh){rt.setSize(bw,bh);texel.set(1/bw,1/bh);validated=false;}renderer.setRenderTarget(rt);
 if(!validated&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){renderer.setRenderTarget(null);disable('framebuffer');return false;}validated=true;
 renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(inkScene,cam);if(shaderFailed){disable('shader');return false;}status='active';return true;
 }catch{try{renderer.setRenderTarget(null);}catch{}disable('unsupported');return false;}}
 return{render,disable,dispose(){disable('disposed');},get status(){return status;}};
}
