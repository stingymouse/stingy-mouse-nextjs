(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,31118,a=>{"use strict";var b=a.i(357081),c=a.i(291152),d=a.i(201378),e=a.i(54135),f=a.i(579641),g=a.i(921566),h=a.i(370142),i=a.i(234275);function j(a){return{target:"heatmapCell",category:"item",id:`${a.rowId}-${a.colId}`,data:{id:`${a.rowId}-${a.colId}`,row:a.rowId,column:a.colId,rowId:a.rowId,colId:a.colId,x:a.colId,y:a.rowId,value:a.value,index:a.index,count:a.totalCount,color:a.color,bounds:{x:a.x,y:a.y,width:a.width,height:a.height}}}}function k(a,b,c){if("circle"===a.shape){let d=a.x+a.width/2,e=a.y+a.height/2,f=a.width/2,g=b-d,h=c-e;return g*g+h*h<=f*f}return(0,g.t)(a.x,a.y,a.width,a.height,a.rx,b,c)}function l(a,b){if(!1===b.isInteractive||0===a.cells.length)return;let c=document.createElementNS(d.t,"rect");c.setAttribute("class","mc-heatmap-webgl-hit"),c.setAttribute("x","0"),c.setAttribute("y","0"),c.setAttribute("width",String(Math.max(0,b.innerWidth))),c.setAttribute("height",String(Math.max(0,b.innerHeight))),c.setAttribute("fill","transparent"),b.layerGroup.appendChild(c);let g=function(a,b){let c=a.rowIds.length,d=a.colIds.length;if(0===c||0===d||0===a.cells.length)return()=>null;let e="function"==typeof b.xScale?.bandwidth?b.xScale.bandwidth():36,f="function"==typeof b.yScale?.bandwidth?b.yScale.bandwidth():36,g=Number(b.xScale?.(a.colIds[0])??0),h=Number(b.xScale?.(a.colIds[d-1])??g),i=Number(b.yScale?.(a.rowIds[0])??0),j=Number(b.yScale?.(a.rowIds[c-1])??i),l=d>1?(h-g)/(d-1):e,m=c>1?(j-i)/(c-1):f;return(b,h)=>{let j=d>1&&Math.abs(l)>1e-6?Math.round((b-g-e/2)/l):0,n=c>1&&Math.abs(m)>1e-6?Math.round((h-i-f/2)/m):0,o=Math.max(0,Math.min(d-1,j)),p=Math.max(0,Math.min(c-1,n)),q=a.cells[p*d+o];if(q&&k(q,b,h))return q;for(let e=-1;e<=1;e++){let f=p+e;if(!(f<0||f>=c))for(let c=-1;c<=1;c++){if(0===e&&0===c)continue;let g=o+c;if(g<0||g>=d)continue;let i=a.cells[f*d+g];if(i&&k(i,b,h))return i}}return null}}(a,b),h=a=>{if("number"!=typeof a.clientX)return null;let{x:c,y:d}=(0,e.i)(a,b);return g(c,d)};b.registerEventTargetResolver?.(c,a=>{let b=h(a);return b?j(b):null}),(0,e.a)(c,h,b.hideTooltip,(a,c)=>{this.setMarkHover(a?.index??-1,1.12),a&&(0,f.n)(a,b,c)})}function m(a,b){if(!this.isAvailable)return!1;let c=this.gl,f=h.n.call(this,c);if(!f)return!1;let g=a.cells,k=g.length;if(b.layerGroup.replaceChildren(),this.lastMode="heatmap",this.markHover[0]=-1,this.lastCount=k,this.lastClip=!1,this.lastBlendMode="normal",0===k)return this.clear(),!0;let m=new Float32Array(4*k),n=new Float32Array(4*k),o=new Float32Array(2*k),p=new Float32Array(k),q=new Map,r=new Map;for(let a=0;a<k;a++){let b=g[a],c=4*a,e=2*a;m[c]=b.x,m[c+1]=b.y,m[c+2]=b.width,m[c+3]=b.height;let f=(0,d.r)(b.color,r,1);n[c]=f[0],n[c+1]=f[1],n[c+2]=f[2],n[c+3]=f[3],o[e]=b.rx,o[e+1]=+("circle"===b.shape),p[a]=(0,d.n)(q,b.rowId)}this.groupNameToIndex=q;let s={rects:m,fillColors:n,cornerAndShape:o,groupIds:p,count:k,mode:"heatmap"},t=(0,i.t)({surface:this,prev:this.quadAnimPrev,next:s,config:b.animationConfig,entranceKind:"fade",upload:a=>h.i.call(this,c,f,a.rects,a.fillColors,a.cornerAndShape,a.groupIds),draw:()=>h.t.call(this)});return this.quadAnimPrev=t?s:null,t||h.i.call(this,c,f,m,n,o,p),h.t.call(this),(0,e.r)(b,g,a=>`${a.rowId}-${a.colId}`,j,a=>"circle"===a.shape?(0,e.n)("circle",{cx:a.x+a.width/2,cy:a.y+a.height/2,r:a.width/2}):(0,e.t)(a.x,a.y,a.width,a.height,a.rx),a=>({type:"cell",label:`${a.rowId} \xd7 ${a.colId}`,seriesId:a.rowId,category:a.colId})),l.call(this,a,b),!0}function n(a){a.renderHeatmapLayer=m}(0,d.i)(h.r,n);var o=a.i(617278),p=a.i(162334);function q(a,b){return Number.isFinite(a)?b.formatNumber(a,{maximumFractionDigits:20}):String(a)}var r=`#version 300 es
precision highp float;

layout(location = 0) in vec2 aRibbonUV;
layout(location = 1) in vec4 aEndpoints;
layout(location = 2) in vec3 aParams;
layout(location = 3) in vec4 aSourceColor;
layout(location = 4) in vec4 aTargetColor;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;

out vec4 vColor;
out float vEdgeDist;
out float vHalfWidth;

void main() {
  float t = aRibbonUV.x;
  float v = aRibbonUV.y;
  float u = 1.0 - t;

  float width = max(0.5, aParams.x);
  float c = aParams.y;
  float isVert = aParams.z;

  float sMajor = 3.0 * u * u * t * c + 3.0 * u * t * t * (1.0 - c) + t * t * t;
  float sMinor = 3.0 * u * t * t + t * t * t;

  float aaPad = 1.0 / max(0.25, uZoom.z);
  float halfW = width * 0.5;
  float offset = v * (halfW + aaPad);

  vec2 plotPos;
  if (isVert > 0.5) {
    plotPos = vec2(
      mix(aEndpoints.x, aEndpoints.z, sMinor) + offset,
      mix(aEndpoints.y, aEndpoints.w, sMajor)
    );
  } else {
    plotPos = vec2(
      mix(aEndpoints.x, aEndpoints.z, sMajor),
      mix(aEndpoints.y, aEndpoints.w, sMinor) + offset
    );
  }

  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vColor = mix(aSourceColor, aTargetColor, sMajor);
  vEdgeDist = offset;
  vHalfWidth = halfW;
}
`,s=`#version 300 es
precision highp float;

in vec4 vColor;
in float vEdgeDist;
in float vHalfWidth;

out vec4 outColor;

void main() {
  float d = abs(vEdgeDist) - vHalfWidth;
  float aa = max(fwidth(d), 0.5);
  float edgeAlpha = 1.0 - smoothstep(-aa, aa, d);
  float alpha = vColor.a * edgeAlpha;
  if (alpha <= 0.002) discard;
  outColor = vec4(vColor.rgb, alpha);
}
`;function t(a,b){if(a<=0)return 0;if(a>=1)return 1;let c=0,d=1;for(let e=0;e<18;e++){let e=(c+d)*.5;(function(a,b){let c=1-a;return 3*c*c*a*b+3*c*a*a*(1-b)+a*a*a})(e,b)<a?c=e:d=e}return(c+d)*.5}function u(a,b,c){for(let d=a.length-1;d>=0;d--){let e=a[d];if(function(a,b,c){let d=Math.max(4,a.x1-a.x0),e=Math.max(4,a.y1-a.y0),f=b-a.x0,g=c-a.y0;if(f<0||g<0||f>d||g>e)return!1;let h=Math.min(d,e)/2;if(h<3)return!0;let i=Math.min(a.borderRadius,h),j=Math.max(0,i-f,f-(d-i)),k=Math.max(0,i-g,g-(e-i));return j*j+k*k<=i*i}(e,b,c))return{kind:"node",id:e.id,node:e}}return null}function v(a,b,c){for(let d=a.length-1;d>=0;d--){let e=a[d];if(function(a,b,c){let d=.5*a.width;if(a.isVertical){let e=Math.min(a.sy,a.ty),f=Math.max(a.sy,a.ty);if(c<e||c>f)return!1;let g=Math.min(a.sx,a.tx)-d,h=Math.max(a.sx,a.tx)+d;if(b<g||b>h)return!1;let i=a.ty-a.sy,j=t(Math.abs(i)>1e-6?(c-a.sy)/i:.5,a.curveness);return Math.abs(b-(a.sx+(a.tx-a.sx)*(3*(1-j)*j*j+j*j*j)))<=d}let e=Math.min(a.sx,a.tx),f=Math.max(a.sx,a.tx);if(b<e||b>f)return!1;let g=Math.min(a.sy,a.ty)-d,h=Math.max(a.sy,a.ty)+d;if(c<g||c>h)return!1;let i=a.tx-a.sx,j=t(Math.abs(i)>1e-6?(b-a.sx)/i:.5,a.curveness);return Math.abs(c-(a.sy+(a.ty-a.sy)*(3*(1-j)*j*j+j*j*j)))<=d}(e,b,c))return{kind:"link",id:e.id,link:e}}return null}function w(a){return{target:"sankeyNode",category:"item",id:a.id,data:{id:a.id,name:a.name,column:a.column,value:a.value,index:a.index,count:a.totalNodes,color:a.color,bounds:{x:a.x0,y:a.y0,width:Math.max(4,a.x1-a.x0),height:Math.max(4,a.y1-a.y0)}}}}function x(a){return{target:"sankeyLink",category:"item",id:a.id,data:{id:a.id,source:a.source.id,sourceName:a.source.name,target:a.target.id,targetName:a.target.name,value:a.value,index:a.index,count:a.totalLinks,width:a.width,color:a.source.color}}}var y={renderLinks:!0,renderNodes:!0};function z(a){let b=this.sankey;b&&0!==this.lastLinkCount&&(a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,144,this.lastLinkCount),a.bindVertexArray(null))}function A(a){let b=this.heatmap;b&&0!==this.lastNodeCount&&(a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.lastNodeCount),a.bindVertexArray(null))}function B(){let a=this.gl;a&&this.isAvailable&&(this.beginDraw(a,"normal"),this.sankeyLinksOnTop?(A.call(this,a),z.call(this,a)):(z.call(this,a),A.call(this,a)),this.endDraw())}function C(a,b,c){let d=this.gl;if(!d||!this.isAvailable||"sankey"!==this.lastMode)return;let{linkSourceColors:e,linkTargetColors:f,nodeColors:g}=function(a,b,c){if(!c)return{linkSourceColors:b.linkSourceColors,linkTargetColors:b.linkTargetColors,nodeColors:b.nodeColors};let d=function(a,b,c=a.focusMode){if("none"===c)return null;let d=new Set,e=new Set;if("adjacency"===c){if("node"===b.kind)for(let c of(d.add(b.id),a.links))(c.source.id===b.id||c.target.id===b.id)&&(e.add(c.id),d.add(c.source.id),d.add(c.target.id));else{let c=a.links.find(a=>a.id===b.id);c&&(e.add(c.id),d.add(c.source.id),d.add(c.target.id))}return{activeNodeIds:d,activeLinkIds:e}}let f=[],g=[],h=new Set,i=new Set;if("node"===b.kind)d.add(b.id),f.push(b.id),g.push(b.id),h.add(b.id),i.add(b.id);else{let c=a.links.find(a=>a.id===b.id);c&&(e.add(c.id),d.add(c.source.id),d.add(c.target.id),f.push(c.source.id),g.push(c.target.id),h.add(c.source.id),i.add(c.target.id))}for(;f.length>0;){let b=f.shift();for(let c of a.links)c.target.id===b&&(e.add(c.id),d.add(c.source.id),h.has(c.source.id)||(h.add(c.source.id),f.push(c.source.id)))}for(;g.length>0;){let b=g.shift();for(let c of a.links)c.source.id===b&&(e.add(c.id),d.add(c.target.id),i.has(c.target.id)||(i.add(c.target.id),g.push(c.target.id)))}return{activeNodeIds:d,activeLinkIds:e}}(a,{kind:c.kind,id:c.id},a.focusMode);if(!d){if("link"!==c.kind)return{linkSourceColors:b.linkSourceColors,linkTargetColors:b.linkTargetColors,nodeColors:b.nodeColors};let a=new Float32Array(b.linkSourceColors),d=new Float32Array(b.linkTargetColors),e=c.link.index,f=Math.min(.92,c.link.opacity+.35);return a[4*e+3]=b.linkPaintAlphas[2*e]*f,d[4*e+3]=b.linkPaintAlphas[2*e+1]*f,{linkSourceColors:a,linkTargetColors:d,nodeColors:b.nodeColors}}let{activeNodeIds:e,activeLinkIds:f}=d,g=new Float32Array(b.linkSourceColors),h=new Float32Array(b.linkTargetColors),i=new Float32Array(b.nodeColors);for(let c=0;c<g.length/4;c++){let d=a.links[c],e=f.has(d.id)?Math.min(.92,d.opacity+.35):Math.max(.06,.18*d.opacity);g[4*c+3]=b.linkPaintAlphas[2*c]*e,h[4*c+3]=b.linkPaintAlphas[2*c+1]*e}for(let c=0;c<i.length/4;c++){let d=a.nodes[c],f=e.has(d.id);i[4*c+3]=f?b.nodeColors[4*c+3]:.22*b.nodeColors[4*c+3]}return{linkSourceColors:g,linkTargetColors:h,nodeColors:i}}(a,b,c);this.lastLinkCount>0&&this.sankey&&(d.bindVertexArray(this.sankey.vao),d.bindBuffer(d.ARRAY_BUFFER,this.sankey.sourceColorVbo),d.bufferData(d.ARRAY_BUFFER,e,d.DYNAMIC_DRAW),d.bindBuffer(d.ARRAY_BUFFER,this.sankey.targetColorVbo),d.bufferData(d.ARRAY_BUFFER,f,d.DYNAMIC_DRAW),d.bindVertexArray(null)),this.lastNodeCount>0&&this.heatmap&&(d.bindVertexArray(this.heatmap.vao),d.bindBuffer(d.ARRAY_BUFFER,this.heatmap.fillVbo),d.bufferData(d.ARRAY_BUFFER,g,d.DYNAMIC_DRAW),d.bindVertexArray(null)),B.call(this)}function D(a){var b;let c,e,f,g,h,i,j;return this.sankey??=(c=(b={linkProgram:(a,b,c)=>this.acquireProgram("sankey",a,b,c),bindInstancedFloatAttr:d.a}).linkProgram(a,r,s),e=a.createVertexArray(),f=a.createBuffer(),g=a.createBuffer(),h=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer(),c&&e&&f&&g&&h&&i&&j?(a.bindVertexArray(e),a.bindBuffer(a.ARRAY_BUFFER,f),a.bufferData(a.ARRAY_BUFFER,function(){let a=new Float32Array(288),b=0;for(let c=0;c<24;c++){let d=c/24,e=(c+1)/24;a[b++]=d,a[b++]=-1,a[b++]=e,a[b++]=-1,a[b++]=d,a[b++]=1,a[b++]=d,a[b++]=1,a[b++]=e,a[b++]=-1,a[b++]=e,a[b++]=1}return a}(),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),b.bindInstancedFloatAttr(a,1,g,4),b.bindInstancedFloatAttr(a,2,h,3),b.bindInstancedFloatAttr(a,3,i,4),b.bindInstancedFloatAttr(a,4,j,4),a.bindVertexArray(null),{program:c,vao:e,stripVbo:f,endpointsVbo:g,paramsVbo:h,sourceColorVbo:i,targetColorVbo:j,uCanvasSize:a.getUniformLocation(c,"uCanvasSize"),uMargin:a.getUniformLocation(c,"uMargin"),uZoom:a.getUniformLocation(c,"uZoom")}):null),this.sankey}function E(a,b,c=y){if(!this.isAvailable)return!1;let f=this.gl,g=c.renderLinks?a.links.length:0,i=c.renderNodes?a.nodes.length:0,j=g>0?D.call(this,f):null,k=i>0?h.n.call(this,f):null;if(g>0&&!j||i>0&&!k)return!1;if(b.layerGroup.replaceChildren(),this.lastMode="sankey",this.sankeyLinksOnTop=!0===c.linksOnTop,this.lastLinkCount=g,this.lastNodeCount=i,this.lastCount=g+i,this.lastClip=!1,this.lastBlendMode="normal",0===this.lastCount)return this.clear(),!0;let l=function(a,b,c,d){let e=d.renderLinks?a.links.length:0,f=d.renderNodes?a.nodes.length:0,g=new Float32Array(4*e),h=new Float32Array(3*e),i=new Float32Array(4*e),j=new Float32Array(4*e),k=new Float32Array(2*e),l=new Float32Array(4*f),m=new Float32Array(4*f),n=new Float32Array(2*f),o=new Map;for(let d=0;d<e;d++){let e=a.links[d],f=4*d,l=3*d;g[f]=e.sx,g[f+1]=e.sy,g[f+2]=e.tx,g[f+3]=e.ty,h[l]=e.width,h[l+1]=e.curveness,h[l+2]=+!!e.isVertical;let m=b.resolveFill?.({id:e.id,seriesId:e.source.id,category:e.target.id,index:e.index,value:e.value,color:e.source.color,chartType:"sankey",target:"link",datum:{id:e.id,source:e.source.id,target:e.target.id,value:e.value}}),n=!!m&&m!==e.source.color&&!m.startsWith("url("),p=n?m:e.source.color,q=n?m:e.target.color,r=c(p,o),s=c(q,o),t=Math.max(0,Math.min(1,e.opacity));k[2*d]=r[3],k[2*d+1]=s[3],i[f]=r[0],i[f+1]=r[1],i[f+2]=r[2],i[f+3]=r[3]*t,j[f]=s[0],j[f+1]=s[1],j[f+2]=s[2],j[f+3]=s[3]*t}for(let d=0;d<f;d++){var p,q;let e=a.nodes[d],f=4*d,g=2*d;l[f]=e.x0,l[f+1]=e.y0,l[f+2]=Math.max(4,e.x1-e.x0),l[f+3]=Math.max(4,e.y1-e.y0);let h=c((p=b.resolveFill?.({id:e.id,seriesId:e.id,category:e.name,index:e.index,value:e.value,color:e.color,chartType:"sankey",target:"node",datum:e}),q=e.color,!p||p.startsWith("url(")?q:p),o,1);m[f]=h[0],m[f+1]=h[1],m[f+2]=h[2],m[f+3]=h[3],n[g]=e.borderRadius,n[g+1]=0}return{linkEndpoints:g,linkParams:h,linkSourceColors:i,linkTargetColors:j,linkPaintAlphas:k,nodeRects:l,nodeColors:m,nodeCornerShape:n}}(a,b,d.r,c);if(j&&(f.bindVertexArray(j.vao),f.bindBuffer(f.ARRAY_BUFFER,j.endpointsVbo),f.bufferData(f.ARRAY_BUFFER,l.linkEndpoints,f.DYNAMIC_DRAW),f.bindBuffer(f.ARRAY_BUFFER,j.paramsVbo),f.bufferData(f.ARRAY_BUFFER,l.linkParams,f.DYNAMIC_DRAW),f.bindBuffer(f.ARRAY_BUFFER,j.sourceColorVbo),f.bufferData(f.ARRAY_BUFFER,l.linkSourceColors,f.DYNAMIC_DRAW),f.bindBuffer(f.ARRAY_BUFFER,j.targetColorVbo),f.bufferData(f.ARRAY_BUFFER,l.linkTargetColors,f.DYNAMIC_DRAW),f.bindVertexArray(null)),k){let a=new Float32Array(i).fill(-1);f.bindVertexArray(k.vao),f.bindBuffer(f.ARRAY_BUFFER,k.rectVbo),f.bufferData(f.ARRAY_BUFFER,l.nodeRects,f.DYNAMIC_DRAW),f.bindBuffer(f.ARRAY_BUFFER,k.fillVbo),f.bufferData(f.ARRAY_BUFFER,l.nodeColors,f.DYNAMIC_DRAW),f.bindBuffer(f.ARRAY_BUFFER,k.cornerShapeVbo),f.bufferData(f.ARRAY_BUFFER,l.nodeCornerShape,f.DYNAMIC_DRAW),f.bindBuffer(f.ARRAY_BUFFER,k.groupVbo),f.bufferData(f.ARRAY_BUFFER,a,f.DYNAMIC_DRAW),f.bindVertexArray(null)}return B.call(this),c.renderLinks&&(0,e.r)(b,a.links,a=>a.id,x,a=>(0,e.n)("path",{d:a.pathD}),a=>({type:"sankey-link",label:`${a.source.name} → ${a.target.name}`,source:a.source.name,target:a.target.name})),c.renderNodes&&(0,e.r)(b,a.nodes,a=>a.id,w,a=>(0,e.t)(a.x0,a.y0,Math.max(4,a.x1-a.x0),Math.max(4,a.y1-a.y0),a.borderRadius),a=>({type:"sankey-node",label:a.name})),function(a,b,c,d,e){if(!1===b.isInteractive||0===a.nodes.length&&0===a.links.length)return;let f=document.createElementNS("http://www.w3.org/2000/svg","rect");f.setAttribute("class","mc-sankey-webgl-hit"),f.setAttribute("x","0"),f.setAttribute("y","0"),f.setAttribute("width",String(Math.max(0,b.innerWidth))),f.setAttribute("height",String(Math.max(0,b.innerHeight))),f.setAttribute("fill","transparent"),b.layerGroup.appendChild(f);let g=e=>{if("number"!=typeof e.clientX)return null;let{x:f,y:g}=c(e,b);return d.linksOnTop&&d.renderLinks?v(a.links,f,g)??(d.renderNodes?u(a.nodes,f,g):null):(d.renderNodes?u(a.nodes,f,g):null)??(d.renderLinks?v(a.links,f,g):null)};b.registerEventTargetResolver?.(f,a=>{let b=g(a);return b?"node"===b.kind?w(b.node):x(b.link):null});let h=null;f.addEventListener("mousemove",a=>{var c,d;let i,j,k,l,m,n,o,r=g(a);(r?.kind!==h?.kind||r?.id!==h?.id)&&(h&&b.hideTooltip(),h=r,f.style.cursor=r?"pointer":"default",e(r),r?.kind==="node"?(c=r.node,i=Math.max(4,c.x1-c.x0),j=Math.max(4,c.y1-c.y0),k=(0,p.h)(b,c.x0+i/2,c.y0+j/2,i,j),b.showTooltip({title:c.name,label:b.i18n.messages.totalFlow,value:c.value,formattedValue:q(c.value,b.i18n),color:c.color,anchor:k,datum:{id:c.id,name:c.name,column:c.column,value:c.value}},a.clientX,a.clientY)):r?.kind==="link"&&(d=r.link,l=(d.sx+d.tx)/2,m=(d.sy+d.ty)/2,n=d.isVertical?Math.max(8,d.width):16,o=d.isVertical?16:Math.max(8,d.width),b.showTooltip({title:`${d.source.name} → ${d.target.name}`,label:b.i18n.messages.flow,value:d.value,formattedValue:q(d.value,b.i18n),color:d.source.color,anchor:(0,p.h)(b,l,m,n,o),datum:{source:d.source.id,sourceName:d.source.name,target:d.target.id,targetName:d.target.name,value:d.value}},a.clientX,a.clientY)))}),f.addEventListener("mouseleave",()=>{h&&(h=null,f.style.cursor="default",e(null),b.hideTooltip())})}(a,b,e.i,c,b=>C.call(this,a,l,b)),!0}function F(a){a.renderSankeyLayer=E,a.drawModes.sankey=B,a.releaseResources((b,c)=>{a.sankey&&function(a,b,c=!0){a.deleteBuffer(b.stripVbo),a.deleteBuffer(b.endpointsVbo),a.deleteBuffer(b.paramsVbo),a.deleteBuffer(b.sourceColorVbo),a.deleteBuffer(b.targetColorVbo),a.deleteVertexArray(b.vao),c&&a.deleteProgram(b.program)}(b,a.sankey,c)})}(0,d.i)(h.r,F);var G=a.i(546167),H=a.i(647524),I=`#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aCenterRadii;
layout(location = 2) in vec4 aArcBounds;
layout(location = 3) in vec4 aFillColor;
layout(location = 4) in mat4 aBoundary0;
layout(location = 8) in mat4 aBoundary1;
layout(location = 12) in mat2x4 aBoundary2;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;
uniform float uHoveredArc;

out vec2 vLocal;
flat out vec2 vRadii;
flat out int vSegmentCount;
flat out mat4 vBoundary0;
flat out mat4 vBoundary1;
flat out mat2x4 vBoundary2;
flat out vec4 vFill;

const float TWO_PI = 6.28318530718;
const float HALF_PI = 1.57079632679;
const float PI = 3.14159265359;

bool angleInSpan(float target, float aMin, float sweep) {
  float diff = mod(target - aMin, TWO_PI);
  return diff <= sweep;
}

void main() {
  float rIn = min(aCenterRadii.z, aCenterRadii.w);
  float rOut = max(aCenterRadii.z, aCenterRadii.w);
  float aMin = min(aArcBounds.x, aArcBounds.y);
  float aMax = max(aArcBounds.x, aArcBounds.y);
  float sweep = max(0.0, aMax - aMin);
  int segmentCount = int(aArcBounds.w);

  vec2 bbMin;
  vec2 bbMax;
  if (segmentCount < 0) {
    bbMin = vec2(-rOut);
    bbMax = vec2(rOut);
  } else {
    vec2 dir0 = vec2(sin(aMin), -cos(aMin));
    vec2 dir1 = vec2(sin(aMax), -cos(aMax));
    vec2 p0 = dir0 * rIn;
    vec2 p1 = dir0 * rOut;
    vec2 p2 = dir1 * rIn;
    vec2 p3 = dir1 * rOut;
    bbMin = min(min(p0, p1), min(p2, p3));
    bbMax = max(max(p0, p1), max(p2, p3));
    if (angleInSpan(0.0, aMin, sweep)) bbMin.y = min(bbMin.y, -rOut);
    if (angleInSpan(HALF_PI, aMin, sweep)) bbMax.x = max(bbMax.x, rOut);
    if (angleInSpan(PI, aMin, sweep)) bbMax.y = max(bbMax.y, rOut);
    if (angleInSpan(PI + HALF_PI, aMin, sweep)) bbMin.x = min(bbMin.x, -rOut);
  }

  float padPx = 2.0 / max(0.25, uZoom.z);
  bbMin -= vec2(padPx);
  bbMax += vec2(padPx);

  vec2 local = mix(bbMin, bbMax, aQuadPos);
  vec2 plotPos = aCenterRadii.xy + local;
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vLocal = local;
  vRadii = vec2(rIn, rOut);
  vSegmentCount = segmentCount;
  vBoundary0 = aBoundary0;
  vBoundary1 = aBoundary1;
  vBoundary2 = aBoundary2;
  float brightness = float(gl_InstanceID) == uHoveredArc ? ${H.t} : 1.0;
  vFill = vec4(min(vec3(1.0), aFillColor.rgb * brightness), aFillColor.a);
}
`,J=`#version 300 es
precision highp float;

in vec2 vLocal;
flat in vec2 vRadii;
flat in int vSegmentCount;
flat in mat4 vBoundary0;
flat in mat4 vBoundary1;
flat in mat2x4 vBoundary2;
flat in vec4 vFill;

out vec4 outColor;

const float TWO_PI = 6.28318530718;

float boundaryValue(int i) {
  if (i < 16) return vBoundary0[i / 4][i % 4];
  if (i < 32) return vBoundary1[(i - 16) / 4][i % 4];
  return vBoundary2[(i - 32) / 4][i % 4];
}

vec4 readSegment(int i) {
  return vec4(boundaryValue(i), boundaryValue(i + 1), boundaryValue(i + 2), boundaryValue(i + 3));
}

vec2 circlePoint(vec4 segment, float advance) {
  float angle = segment.w + advance;
  return segment.xy + segment.z * vec2(cos(angle), sin(angle));
}

float angleProgress(vec2 p, float start, float sweep) {
  return mod(sign(sweep) * (atan(p.y, p.x) - start), TWO_PI);
}

void visitLine(vec2 a, vec2 b, inout int winding, inout float distance) {
  vec2 edge = b - a;
  vec2 relative = vLocal - a;
  float t = clamp(dot(relative, edge) / max(dot(edge, edge), 1e-12), 0.0, 1.0);
  distance = min(distance, length(relative - t * edge));
  if ((a.y > vLocal.y) != (b.y > vLocal.y) && relative.x < relative.y * edge.x / edge.y) {
    winding += int(sign(edge.y));
  }
}

void visitArc(vec4 segment, float sweep, inout int winding, inout float distance) {
  float r = segment.z;
  if (r <= 0.0) return;
  vec2 relative = vLocal - segment.xy;
  if (angleProgress(relative, segment.w, sweep) <= abs(sweep)) {
    distance = min(distance, abs(length(relative) - r));
  }
  if (abs(relative.y) < r) {
    float dx = sqrt((r + relative.y) * (r - relative.y));
    if (relative.x < -dx && angleProgress(vec2(-dx, relative.y), segment.w, sweep) < abs(sweep)) {
      winding -= int(sign(sweep));
    }
    if (relative.x < dx && angleProgress(vec2(dx, relative.y), segment.w, sweep) < abs(sweep)) {
      winding += int(sign(sweep));
    }
  }
}

float sectorDistance() {
  int last = (vSegmentCount - 1) * 5;
  vec2 previous = circlePoint(readSegment(last), boundaryValue(last + 4));
  int winding = 0;
  float distance = 1e10;
  for (int segment = 0; segment < vSegmentCount; segment++) {
    int i = segment * 5;
    vec4 circle = readSegment(i);
    float sweep = boundaryValue(i + 4);
    visitLine(previous, circlePoint(circle, 0.0), winding, distance);
    visitArc(circle, sweep, winding, distance);
    previous = circlePoint(circle, sweep);
  }
  return winding == 0 ? distance : -distance;
}

void main() {
  if (vSegmentCount == 0) discard;
  float r = length(vLocal);
  float d = vSegmentCount > 0 ? sectorDistance() : r - vRadii.y;
  if (vSegmentCount < 0 && vRadii.x > 0.0) d = max(d, vRadii.x - r);
  float aa = max(fwidth(d) * 0.5, 0.35);
  float alpha = vFill.a * (1.0 - smoothstep(-aa, aa, d));
  if (alpha <= 0.002) discard;
  outColor = vec4(vFill.rgb, alpha);
}
`,K=2*Math.PI;function L(a){let b=a%K;return b<0?b+K:b}var M=2*Math.PI;function N(a){return{target:"sunburstArc",category:"item",id:a.name,data:{id:a.name,name:a.name,breadcrumb:a.breadcrumb,pathNames:a.pathNames,depth:a.depth,value:a.value,percentage:a.percentage,index:a.index,count:a.totalCount,hasChildren:a.hasChildren,color:a.color}}}function O(a){let b=a%M;return b<0?b+M:b}function P(a,b,c,d,e){let f=a.arc.geometry;if(b<Math.min(f.innerRadius,f.outerRadius)||b>Math.max(f.innerRadius,f.outerRadius))return!1;let g=O(c-a.aMin);return(a.sweep>=M-1e-4||g<=a.sweep)&&a.contains(d,e)}function Q(a){return this.sunburst??=function(a,b,c){let d=b(a,I,J),e=a.createVertexArray(),f=a.createBuffer(),g=a.createBuffer(),h=a.createBuffer(),i=a.createBuffer(),j=a.createBuffer();if(!d||!e||!f||!g||!h||!i||!j)return null;a.bindVertexArray(e),a.bindBuffer(a.ARRAY_BUFFER,f),a.bufferData(a.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),c(a,1,g,4),c(a,2,h,4),c(a,3,i,4),a.bindBuffer(a.ARRAY_BUFFER,j);let k=40*Float32Array.BYTES_PER_ELEMENT;for(let b=0;b<10;b++){let c=4+b;a.enableVertexAttribArray(c),a.vertexAttribPointer(c,4,a.FLOAT,!1,k,4*b*Float32Array.BYTES_PER_ELEMENT),a.vertexAttribDivisor(c,1)}return a.bindVertexArray(null),{program:d,vao:e,quadVbo:f,centerRadiiVbo:g,arcBoundsVbo:h,fillVbo:i,boundaryVbo:j,uCanvasSize:a.getUniformLocation(d,"uCanvasSize"),uMargin:a.getUniformLocation(d,"uMargin"),uZoom:a.getUniformLocation(d,"uZoom"),uHoveredArc:a.getUniformLocation(d,"uHoveredArc")}}(a,(a,b,c)=>this.acquireProgram("sunburst",a,b,c),d.a),this.sunburst}function R(){var a,b,c,d;let e=this.gl,f=this.sunburst;e&&f&&this.isAvailable&&(this.beginDraw(e,"normal"),a=this.dims,b=this.transform,c=this.lastCount,d=this.hoveredSunburstArc,e.useProgram(f.program),e.uniform2f(f.uCanvasSize,a.width,a.height),e.uniform2f(f.uMargin,a.marginLeft,a.marginTop),e.uniform3f(f.uZoom,b.x,b.y,b.k),e.uniform1f(f.uHoveredArc,d),e.bindVertexArray(f.vao),e.drawArraysInstanced(e.TRIANGLES,0,6,c),e.bindVertexArray(null),this.endDraw())}function S(a,b,c){if(!this.isAvailable)return!1;let f=this.gl,g=Q.call(this,f);if(!g)return!1;let h=a.arcs.length;if(b.layerGroup.replaceChildren(),this.lastMode="sunburst",this.hoveredSunburstArc=-1,this.lastCount=h,this.lastClip=!1,this.lastBlendMode="normal",0===h)return this.clear(),!0;let i=function(a,b,c){let d=a.arcs,e=d.length,f=new Float32Array(4*e),g=new Float32Array(4*e),h=new Float32Array(4*e),i=new Float32Array(40*e),j=new Map;for(let k=0;k<e;k++){let e=d[k],l=e.geometry,m=4*k;f[m]=a.cx,f[m+1]=a.cy,f[m+2]=l.innerRadius,f[m+3]=l.outerRadius,g[m]=l.startAngle,g[m+1]=l.endAngle,g[m+2]=l.padAngle,g[m+3]=function(a,b,c,d){if(1e-12>=Math.abs(a.outerRadius-a.innerRadius))return 0;if(Math.abs(a.endAngle-a.startAngle)>K-1e-12)return -1;let e=0,f=0,g=0,h=!1;for(let[,a,i]of b.matchAll(/([MLA])([^MLAZ]+)/g)){let b=i.split(",").map(Number);if("A"===a){if(5*e==40)return 0;(function(a,b,c,d,e){let[f,,,g,h,i,j]=e,k=(c-i)/2,l=(d-j)/2,m=Math.hypot(k,l);if(m<=1e-12||f<=0)return!1;let n=Math.max(f,m),o=(g===h?-1:1)*Math.sqrt((n/m)**2-1),p=(c+i)/2+o*l,q=(d+j)/2-o*k,r=Math.atan2(d-q,c-p),s=Math.atan2(j-q,i-p),t=h?1:-1;return a[b]=p,a[b+1]=q,a[b+2]=n,a[b+3]=r,a[b+4]=t*L(t*(s-r)),!0})(c,d+5*e,f,g,b)&&e++,f=b[5],g=b[6],h=!1}else[f,g]=b,h="L"===a}if(e>0&&h){if(5*e==40)return 0;c[d+5*e]=f,c[d+5*e+1]=g,e++}return e}(l,e.pathD,i,40*k);let n=c(function(a,b){let c=b.resolveFill?.({id:a.name,seriesId:a.pathNames[0]||a.name,category:a.pathNames[0]||a.name,index:a.index,value:a.value,color:a.color,chartType:"sunburst",target:"arc",datum:{id:a.name,name:a.name,breadcrumb:a.breadcrumb,pathNames:a.pathNames,depth:a.depth,value:a.value}});return c&&!c.trim().startsWith("url(")?c:a.color}(e,b),j,1);h[m]=n[0],h[m+1]=n[1],h[m+2]=n[2],h[m+3]=n[3]}return{centerRadii:f,arcBounds:g,fillColors:h,boundary:i}}(a,b,d.r);return f.bindVertexArray(g.vao),f.bindBuffer(f.ARRAY_BUFFER,g.centerRadiiVbo),f.bufferData(f.ARRAY_BUFFER,i.centerRadii,f.DYNAMIC_DRAW),f.bindBuffer(f.ARRAY_BUFFER,g.arcBoundsVbo),f.bufferData(f.ARRAY_BUFFER,i.arcBounds,f.DYNAMIC_DRAW),f.bindBuffer(f.ARRAY_BUFFER,g.fillVbo),f.bufferData(f.ARRAY_BUFFER,i.fillColors,f.DYNAMIC_DRAW),f.bindBuffer(f.ARRAY_BUFFER,g.boundaryVbo),f.bufferData(f.ARRAY_BUFFER,i.boundary,f.DYNAMIC_DRAW),f.bindVertexArray(null),R.call(this),(0,e.r)(b,a.arcs,a=>a.name,N,b=>(0,e.n)("path",{d:b.pathD,transform:`translate(${a.cx}, ${a.cy})`}),a=>({type:"sunburst-arc",label:a.breadcrumb,category:a.pathNames[0]||a.name})),function(a,b,c){if(!1===b.isInteractive||0===a.arcs.length)return;let d=document.createElementNS("http://www.w3.org/2000/svg","rect");d.setAttribute("class","mc-sunburst-webgl-hit"),d.setAttribute("x","0"),d.setAttribute("y","0"),d.setAttribute("width",String(Math.max(0,b.innerWidth))),d.setAttribute("height",String(Math.max(0,b.innerHeight))),d.setAttribute("fill","transparent"),b.layerGroup.appendChild(d);let e=function(a,b){if(0===a.arcs.length)return()=>null;let c=a.startAngle*Math.PI/180,d=a.endAngle*Math.PI/180,e=Math.min(c,d),f=Math.abs(d-c)<=M+1e-4,g=new Map;for(let c=0;c<a.arcs.length;c++){let d=a.arcs[c],f=d.geometry,h=Math.min(f.startAngle,f.endAngle),i=Math.max(f.startAngle,f.endAngle),j=b.arcBounds[4*c+3],k=(a,d)=>-1===j||j>0&&function(a,b,c,d,e){let f=0,g=d+(e-1)*5,h=c[g+3]+c[g+4],i=c[g]+c[g+2]*Math.cos(h),j=c[g+1]+c[g+2]*Math.sin(h);for(let e=d;e<=g;e+=5){var k,l;let d=c[e],g=c[e+1],h=c[e+2],m=c[e+3],n=c[e+4],o=d+h*Math.cos(m),p=g+h*Math.sin(m);k=i,(l=j)>b!=p>b&&a<k+(b-l)*(o-k)/(p-l)&&(f+=Math.sign(p-j)),f+=function(a,b,c,d,e,f,g){let h=b-d;if(Math.abs(h)>=e)return 0;let i=Math.sqrt((e+h)*(e-h)),j=Math.sign(g),k=Math.abs(g),l=b=>{let d=L(j*(Math.atan2(h,b)-f));return a<c+b&&d<k};return j*(Number(l(i))-Number(l(-i)))}(a,b,d,g,h,m,n),i=d+h*Math.cos(m+n),j=g+h*Math.sin(m+n)}return 0!==f}(a,d,b.boundary,40*c,j),l=Math.min(f.innerRadius,f.outerRadius),m=Math.max(f.innerRadius,f.outerRadius),n={arc:d,contains:k,aMin:h,aMax:i,sweep:i-h,relMin:h-e,relMax:i-e},o=g.get(d.depth);o?(l<o.minInner&&(o.minInner=l),m>o.maxOuter&&(o.maxOuter=m)):(o={minInner:l,maxOuter:m,entries:[]},g.set(d.depth,o)),o.entries.push(n)}let h=Array.from(g.values());if(f)for(let a of h)a.entries.sort((a,b)=>a.relMin-b.relMin);return(b,c)=>{let d=b-a.cx,g=c-a.cy,i=Math.hypot(d,g),j=Math.atan2(d,-g),k=O(j-e);for(let a=0;a<h.length;a++){let b=h[a];if(i<b.minInner||i>b.maxOuter)continue;let c=function(a,b,c,d,e,f,g){let h=a.entries;if(g&&h.length>16){let a=0,g=h.length-1,i=-1;for(;a<=g;){let b=Math.trunc((a+g)/2);h[b].relMin<=d?(i=b,a=b+1):g=b-1}if(i>=0){let a=h[i];if(d<=a.relMax&&P(a,b,c,e,f))return a.arc}}for(let a=0;a<h.length;a++)if(P(h[a],b,c,e,f))return h[a].arc;return null}(b,i,j,k,d,g,f);if(c)return c}return null}}(a,c.packed),f=a=>{if("number"!=typeof a.clientX)return null;let{x:d,y:f}=c.resolvePlotCoords(a,b);return e(d,f)};b.registerEventTargetResolver?.(d,a=>{let b=f(a);return b?N(b):null});let g=null,h=e=>{let f;if(g&&b.hideTooltip(),g=e,d.style.cursor=a.interactiveDrilldown&&e?.hasChildren?"pointer":"default","none"!==a.focusMode){let b=c.packed.fillColors,d=e?(0,H.r)(a,e.pathNames):null;f=d?function(a,b,c){let d=new Float32Array(b);for(let e=0;e<a.arcs.length;e++)c.has(a.arcs[e].pathKey)||(d[4*e+3]=.25*b[4*e+3]);return d}(a,b,d):b}c.onHoverChange(e?.index??-1,f)};if(d.addEventListener("mousemove",c=>{let d=f(c);d!==g&&(h(d),d&&(0,H.n)(d,b,a.cx,a.cy,c))}),d.addEventListener("mouseleave",()=>{g&&h(null)}),a.interactiveDrilldown&&c.callbacks?.onDrilldown){let a=c.callbacks.onDrilldown;d.addEventListener("click",c=>{if(b.isSelectionEnabled)return;let d=f(c);d?.hasChildren&&(b.hideTooltip(),a(d.pathNames))})}}(a,b,{resolvePlotCoords:e.i,packed:i,onHoverChange:(a,b)=>{var c,d;this.isAvailable&&this.gl&&this.sunburst&&(this.hoveredSunburstArc=a,b&&(c=this.gl,d=this.sunburst,c.bindBuffer(c.ARRAY_BUFFER,d.fillVbo),c.bufferData(c.ARRAY_BUFFER,b,c.DYNAMIC_DRAW)),R.call(this))},callbacks:c}),!0}function T(a){a.renderSunburstLayer=S,a.drawModes.sunburst=R,a.releaseResources((b,c)=>{a.sunburst&&function(a,b,c=!0){a.deleteBuffer(b.quadVbo),a.deleteBuffer(b.centerRadiiVbo),a.deleteBuffer(b.arcBoundsVbo),a.deleteBuffer(b.fillVbo),a.deleteBuffer(b.boundaryVbo),a.deleteVertexArray(b.vao),c&&a.deleteProgram(b.program)}(b,a.sunburst,c)})}(0,d.i)(T);var U=a.i(43981),V=a.i(84774);function W(a,b,c){if(!this.isAvailable)return null;let e=this.gl,f=a(d.r);if(!f)return this.clear(),null;let g=f.segGroup.length,h=f.pointSymbol.length,i=g?U.n.call(this,e):null,j=h?V.n.call(this,e):null;if(g&&!i||h&&!j)return this.clear(),null;this.lastMode="tree",this.lastCount=g+h,this.lineAreaCount=0,this.lineSegCount=g,this.linePointCount=h,this.linePointStrokeWidth=c,this.treeLinksOnTop=b;let k=(a,b)=>{e.bindBuffer(e.ARRAY_BUFFER,a),e.bufferData(e.ARRAY_BUFFER,b,e.DYNAMIC_DRAW)};return i&&(k(i.pointsVbo,f.segPoints),k(i.colorVbo,f.segColor),k(i.styleVbo,f.segStyle),k(i.groupVbo,f.segGroup),k(i.clipBoundsVbo,f.segClipBounds)),j&&(k(j.posRadRotVbo,f.pointPosRadRot),k(j.fillVbo,f.pointFill),k(j.strokeVbo,f.pointStroke),k(j.symbolVbo,f.pointSymbol),k(j.groupVbo,f.pointGroup)),U.t.call(this),{geometry:f,update:a=>{if(!this.isAvailable)return;let b=(a,b,c,d)=>{c!==d&&(e.bindBuffer(e.ARRAY_BUFFER,a),e.bufferSubData(e.ARRAY_BUFFER,16*c,b,4*c,(d-c)*4))};if(i)for(let[c,d]of a.links)b(i.colorVbo,f.segColor,c,d),b(i.styleVbo,f.segStyle,c,d);if(j)for(let[c,d]of a.nodes)b(j.posRadRotVbo,f.pointPosRadRot,c,d),b(j.fillVbo,f.pointFill,c,d),b(j.strokeVbo,f.pointStroke,c,d);U.t.call(this)}}}function X(a){a.renderTreeLayer=W,a.drawModes.tree=U.t}function Y(a){return{target:"treemapTile",category:"item",id:a.name,data:{id:a.name,name:a.name,category:a.category,value:a.value,index:a.index,count:a.totalLeaves,color:a.color,bounds:{x:a.x0,y:a.y0,width:a.width,height:a.height}}}}function Z(a,b,c){for(let d=a.length-1;d>=0;d--){let e=a[d];if(e.width>2&&e.height>2&&(0,g.t)(e.x0,e.y0,e.width,e.height,e.rx,b,c))return e}return null}function $(a,b,c,h,i){if(!1===h.isInteractive||0===b.length)return;let j=a.isDrilledDown&&a.breadcrumbHeight>0?a.breadcrumbHeight:0,k=document.createElementNS(d.t,"rect");k.setAttribute("class","mc-treemap-webgl-hit"),k.setAttribute("x","0"),k.setAttribute("y",String(j)),k.setAttribute("width",String(Math.max(0,h.innerWidth))),k.setAttribute("height",String(Math.max(0,h.innerHeight-j))),k.setAttribute("fill","transparent"),h.layerGroup.appendChild(k);let l=function(a,b,c){let d=a.length;if(0===d)return()=>null;if(d<=64)return(b,c)=>{for(let e=d-1;e>=0;e--){let d=a[e];if((0,g.t)(d.x0,d.y0,d.width,d.height,d.rx,b,c))return e}return null};let e=Math.max(1,b/24),f=Math.max(1,c/24),h=Array(576);for(let b=0;b<d;b++){let c=a[b],d=Math.max(0,Math.min(23,Math.floor(c.x0/e))),g=Math.max(0,Math.min(23,Math.floor((c.x0+c.width)/e))),i=Math.max(0,Math.min(23,Math.floor(c.y0/f))),j=Math.max(0,Math.min(23,Math.floor((c.y0+c.height)/f)));for(let a=i;a<=j;a++){let c=24*a;for(let a=d;a<=g;a++){let d=c+a,e=h[d];e||(e=[],h[d]=e),e.push(b)}}}return(b,c)=>{let d=Math.floor(b/e),i=Math.floor(c/f);if(d<0||d>=24||i<0||i>=24)return null;let j=h[24*i+d];if(!j)return null;for(let d=j.length-1;d>=0;d--){let e=a[j[d]];if((0,g.t)(e.x0,e.y0,e.width,e.height,e.rx,b,c))return j[d]}return null}}(b,h.innerWidth,h.innerHeight),m=a=>{if("number"!=typeof a.clientX)return null;let{x:b,y:c}=(0,e.i)(a,h);return l(b,c)};h.registerEventTargetResolver?.(k,a=>{let c=m(a);return null===c?null:Y(b[c])});let n=a.interactiveDrilldown&&i?(b,c)=>{if(null!==b)return"pointer";let{x:d,y:f}=(0,e.i)(c,h);return Z(a.parents,d,f)?"pointer":"default"}:void 0;(0,e.a)(k,m,h.hideTooltip,(a,d)=>{this.setMarkHover(null===a?-1:a+c,1.1),null!==a&&(0,f.r)(b[a],h,d)},n),a.interactiveDrilldown&&i&&k.addEventListener("click",c=>{if(h.isSelectionEnabled)return;let{x:d,y:f}=(0,e.i)(c,h),g=l(d,f);if(null!==g){let a=b[g];a.drillPathNames&&a.drillPathNames.length>0&&(h.hideTooltip(),i(a.drillPathNames));return}let j=Z(a.parents,d,f);j&&(h.hideTooltip(),i(j.pathNames))})}function _(a,b,c){if(!this.isAvailable)return!1;let f=this.gl,g=h.n.call(this,f);if(!g)return!1;let i=a.leaves.filter(a=>a.width>1&&a.height>1),j=a.parents.filter(a=>a.width>2&&a.height>2),k=[...j,...i],l=k.length;if(b.layerGroup.replaceChildren(),b.state.renderedLeaves=i,this.lastMode="treemap",this.markHover[0]=-1,this.lastCount=l,this.lastClip=!1,this.lastBlendMode="normal",0===l)return this.clear(),!0;let m=new Float32Array(4*l),n=new Float32Array(4*l),o=new Float32Array(2*l),p=new Float32Array(l),q=new Map,r=new Map;for(let a=0;a<l;a++){let b=k[a],c=4*a,e=2*a;m[c]=b.x0,m[c+1]=b.y0,m[c+2]=b.width,m[c+3]=b.height;let f=(0,d.r)(b.color,r,b.opacity);n[c]=f[0],n[c+1]=f[1],n[c+2]=f[2],n[c+3]=f[3],o[e]=b.rx,p[a]=(0,d.n)(q,b.pathNames[0]||b.name)}return this.groupNameToIndex=q,h.i.call(this,f,g,m,n,o,p),(0,e.r)(b,i,a=>a.name,Y,a=>(0,e.t)(a.x0,a.y0,a.width,a.height,a.rx),a=>({type:"treemap-tile",label:a.name})),h.t.call(this),$.call(this,a,i,j.length,b,c?.onDrilldown),!0}function aa(a){a.renderTreemapLayer=_,a.drawModes.treemap=h.t}(0,d.i)(V.r,U.r,X),(0,d.i)(h.r,aa);var ab=(0,b.t)({createWebGL2ChartSurface:()=>ac}),ac=(0,d.i)(V.r,h.r,U.r,c.t,n,o.t,F,G.t,T,X,aa);a.s(["n",0,ab,"t",0,ac],31118)}]);