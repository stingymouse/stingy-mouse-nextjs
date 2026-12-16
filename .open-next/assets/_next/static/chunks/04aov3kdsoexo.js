(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,617278,43981,a=>{"use strict";var b=a.i(357081),c=a.i(162334),d=a.i(397575),e=a.i(54135),f=a.i(201378),g=a.i(84774),h=`#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aTop;
layout(location = 2) in vec4 aBotAndAlpha;
layout(location = 3) in vec4 aColor;
layout(location = 4) in float aGroupId;
layout(location = 5) in vec4 aClipBounds;
layout(location = 6) in vec2 aGradY;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;
uniform vec4 uBrushRect;
uniform vec3 uHighlight;

out vec2 vPlotPos;
out vec4 vClipBounds;
out vec2 vGradY;
out vec2 vGradAlphas;
out vec4 vColor;

void main() {
  float x = mix(aTop.x, aTop.z, aQuadPos.x);
  float yTop = mix(aTop.y, aTop.w, aQuadPos.x);
  float yBot = mix(aBotAndAlpha.x, aBotAndAlpha.y, aQuadPos.x);
  float y = mix(yTop, yBot, aQuadPos.y);

  vec2 plotPos = vec2(x, y);
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  float alphaScale = 1.0;
  if (uBrushRect.z > uBrushRect.x && uBrushRect.w > uBrushRect.y) {
    vec2 midPlot = vec2(
      (aTop.x + aTop.z) * 0.5,
      (aTop.y + aTop.w) * 0.5
    );
    vec2 midScreen = (midPlot + uMargin) * uZoom.z + uZoom.xy;
    bool inBrush =
      midScreen.x >= uBrushRect.x &&
      midScreen.x <= uBrushRect.z &&
      midScreen.y >= uBrushRect.y &&
      midScreen.y <= uBrushRect.w;
    if (!inBrush) alphaScale = min(alphaScale, uHighlight.z);
  }
  if (uHighlight.y >= 0.0 && abs(aGroupId - uHighlight.y) > 0.5) {
    alphaScale = min(alphaScale, uHighlight.z);
  }

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vPlotPos = plotPos;
  vClipBounds = aClipBounds;
  vGradY = aGradY;
  vGradAlphas = aBotAndAlpha.zw;
  vColor = vec4(aColor.rgb, aColor.a * alphaScale);
}
`,i=`#version 300 es
precision highp float;

in vec2 vPlotPos;
in vec4 vClipBounds;
in vec2 vGradY;
in vec2 vGradAlphas;
in vec4 vColor;

out vec4 outColor;

void main() {
  if (
    vPlotPos.x < vClipBounds.x ||
    vPlotPos.x > vClipBounds.z ||
    vPlotPos.y < vClipBounds.y ||
    vPlotPos.y > vClipBounds.w
  ) {
    discard;
  }
  float spanY = max(1e-5, vGradY.y - vGradY.x);
  float u = clamp((vPlotPos.y - vGradY.x) / spanY, 0.0, 1.0);
  float gradAlpha = mix(vGradAlphas.x, vGradAlphas.y, u);
  float finalAlpha = vColor.a * gradAlpha;
  if (finalAlpha <= 0.002) discard;
  outColor = vec4(vColor.rgb, finalAlpha);
}
`,j=`#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aPoints;
layout(location = 2) in vec4 aColor;
layout(location = 3) in vec4 aStyle;
layout(location = 4) in float aGroupId;
layout(location = 5) in vec4 aClipBounds;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;
uniform vec4 uBrushRect;
uniform vec3 uHighlight;

out vec2 vLocal;
out vec2 vPlotPos;
out vec4 vClipBounds;
out float vSegLen;
out float vHalfWidth;
out vec3 vDash;
out vec4 vColor;

void main() {
  vec2 p0 = aPoints.xy;
  vec2 p1 = aPoints.zw;
  vec2 dir = p1 - p0;
  float segLen = length(dir);
  vec2 tangent = segLen > 1e-5 ? dir / segLen : vec2(1.0, 0.0);
  vec2 normal = vec2(-tangent.y, tangent.x);

  float halfW = max(0.25, aStyle.x * 0.5);
  float aaPad = 1.5 / max(uZoom.z, 0.25);
  float capPad = halfW + aaPad;

  float along = mix(-capPad, segLen + capPad, aQuadPos.x * 0.5 + 0.5);
  float across = aQuadPos.y * capPad;

  vec2 plotPos = p0 + tangent * along + normal * across;
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  float alphaScale = 1.0;
  if (uBrushRect.z > uBrushRect.x && uBrushRect.w > uBrushRect.y) {
    vec2 midScreen = ((p0 + p1) * 0.5 + uMargin) * uZoom.z + uZoom.xy;
    bool inBrush =
      midScreen.x >= uBrushRect.x &&
      midScreen.x <= uBrushRect.z &&
      midScreen.y >= uBrushRect.y &&
      midScreen.y <= uBrushRect.w;
    if (!inBrush) alphaScale = min(alphaScale, uHighlight.z);
  }
  if (uHighlight.y >= 0.0 && abs(aGroupId - uHighlight.y) > 0.5) {
    alphaScale = min(alphaScale, uHighlight.z);
  }

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vLocal = vec2(along, across);
  vPlotPos = plotPos;
  vClipBounds = aClipBounds;
  vSegLen = segLen;
  vHalfWidth = halfW;
  vDash = aStyle.yzw;
  vColor = vec4(aColor.rgb, aColor.a * alphaScale);
}
`,k=`#version 300 es
precision highp float;

in vec2 vLocal;
in vec2 vPlotPos;
in vec4 vClipBounds;
in float vSegLen;
in float vHalfWidth;
in vec3 vDash;
in vec4 vColor;

out vec4 outColor;

void main() {
  if (
    vPlotPos.x < vClipBounds.x ||
    vPlotPos.x > vClipBounds.z ||
    vPlotPos.y < vClipBounds.y ||
    vPlotPos.y > vClipBounds.w
  ) {
    discard;
  }
  float clampedX = clamp(vLocal.x, 0.0, vSegLen);
  float d = length(vec2(vLocal.x - clampedX, vLocal.y)) - vHalfWidth;
  float aa = max(fwidth(d) * 0.75, 0.35);
  float alpha = 1.0 - smoothstep(-aa, aa, d);

  float dashLen = vDash.x;
  float gapLen = vDash.y;
  float period = dashLen + gapLen;
  if (period > 0.001 && gapLen > 0.001) {
    float distAlong = vDash.z + clampedX;
    float p = mod(distAlong + gapLen * 0.5, period) - period * 0.5;
    float sdDash = abs(p) - dashLen * 0.5;
    alpha *= 1.0 - smoothstep(-aa, aa, sdDash);
  }

  float finalAlpha = vColor.a * alpha;
  if (finalAlpha <= 0.002) discard;
  outColor = vec4(vColor.rgb, finalAlpha);
}
`;function l(a){if(this.linePointCount>0&&this.scatter){let b=this.scatter;a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform2f(b.uInnerSize,this.dims.innerWidth,this.dims.innerHeight),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),a.uniform1f(b.uClip,0),a.uniform1f(b.uStrokeWidth,this.linePointStrokeWidth),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.linePointCount),a.bindVertexArray(null)}}function m(a){if(this.lineSegCount>0&&this.lineSeg){let b=this.lineSeg;a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.lineSegCount),a.bindVertexArray(null)}}function n(){let a=this.gl;if(a&&this.isAvailable){if(this.beginDraw(a,"normal"),this.lineAreaCount>0&&this.lineArea){let b=this.lineArea;a.useProgram(b.program),a.uniform2f(b.uCanvasSize,this.dims.width,this.dims.height),a.uniform2f(b.uMargin,this.dims.marginLeft,this.dims.marginTop),a.uniform3f(b.uZoom,this.transform.x,this.transform.y,this.transform.k),this.applyInteractionUniforms(a,b),a.bindVertexArray(b.vao),a.drawArraysInstanced(a.TRIANGLES,0,6,this.lineAreaCount),a.bindVertexArray(null)}"tree"===this.lastMode&&this.treeLinksOnTop?(l.call(this,a),m.call(this,a)):(m.call(this,a),l.call(this,a)),this.endDraw()}}function o(a){if(this.lineArea)return this.lineArea;let b=this.acquireProgram("lineArea",a,h,i),c=a.createVertexArray(),d=a.createBuffer(),e=a.createBuffer(),g=a.createBuffer(),j=a.createBuffer(),k=a.createBuffer(),l=a.createBuffer(),m=a.createBuffer();return b&&c&&d&&e&&g&&j&&k&&l&&m?(a.bindVertexArray(c),a.bindBuffer(a.ARRAY_BUFFER,d),a.bufferData(a.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),(0,f.a)(a,1,e,4),(0,f.a)(a,2,g,4),(0,f.a)(a,3,j,4),(0,f.a)(a,4,k,1),(0,f.a)(a,5,l,4),(0,f.a)(a,6,m,2),a.bindVertexArray(null),this.lineArea={program:b,vao:c,quadVbo:d,topVbo:e,botAlphaVbo:g,colorVbo:j,groupVbo:k,clipBoundsVbo:l,gradYVbo:m,uCanvasSize:a.getUniformLocation(b,"uCanvasSize"),uMargin:a.getUniformLocation(b,"uMargin"),uZoom:a.getUniformLocation(b,"uZoom"),uBrushRect:a.getUniformLocation(b,"uBrushRect"),uHighlight:a.getUniformLocation(b,"uHighlight")},this.lineArea):null}function p(a){if(this.lineSeg)return this.lineSeg;let b=this.acquireProgram("lineSeg",a,j,k),c=a.createVertexArray(),d=a.createBuffer(),e=a.createBuffer(),g=a.createBuffer(),h=a.createBuffer(),i=a.createBuffer(),l=a.createBuffer();return b&&c&&d&&e&&g&&h&&i&&l?(a.bindVertexArray(c),a.bindBuffer(a.ARRAY_BUFFER,d),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),(0,f.a)(a,1,e,4),(0,f.a)(a,2,g,4),(0,f.a)(a,3,h,4),(0,f.a)(a,4,i,1),(0,f.a)(a,5,l,4),a.bindVertexArray(null),this.lineSeg={program:b,vao:c,quadVbo:d,pointsVbo:e,colorVbo:g,styleVbo:h,groupVbo:i,clipBoundsVbo:l,uCanvasSize:a.getUniformLocation(b,"uCanvasSize"),uMargin:a.getUniformLocation(b,"uMargin"),uZoom:a.getUniformLocation(b,"uZoom"),uBrushRect:a.getUniformLocation(b,"uBrushRect"),uHighlight:a.getUniformLocation(b,"uHighlight")},this.lineSeg):null}function q(a){let b=this.gl,c=a.areaCount>0?o.call(this,b):null;if(a.areaCount>0&&!c)return!1;let d=a.segCount>0?p.call(this,b):null;if(a.segCount>0&&!d)return!1;let e=a.pointCount>0?g.n.call(this,b):null;if(a.pointCount>0&&!e)return!1;if(this.lastMode="line",this.markHover[0]=-1,this.lineAreaCount=a.areaCount,this.lineSegCount=a.segCount,this.linePointCount=a.pointCount,this.linePointStrokeWidth=a.pointStrokeWidth,this.lastCount=a.areaCount+a.segCount+a.pointCount,this.lastClip=!1,this.lastBlendMode="normal",0===this.lastCount)return this.clear(),!0;let f=new Map;for(let b=0;b<a.groupNames.length;b++)f.set(a.groupNames[b],b);return this.groupNameToIndex=f,c&&a.areaCount>0&&(b.bindVertexArray(c.vao),b.bindBuffer(b.ARRAY_BUFFER,c.topVbo),b.bufferData(b.ARRAY_BUFFER,a.areaTop,b.DYNAMIC_DRAW),b.bindBuffer(b.ARRAY_BUFFER,c.botAlphaVbo),b.bufferData(b.ARRAY_BUFFER,a.areaBotAlpha,b.DYNAMIC_DRAW),b.bindBuffer(b.ARRAY_BUFFER,c.colorVbo),b.bufferData(b.ARRAY_BUFFER,a.areaColor,b.DYNAMIC_DRAW),b.bindBuffer(b.ARRAY_BUFFER,c.groupVbo),b.bufferData(b.ARRAY_BUFFER,a.areaGroup,b.DYNAMIC_DRAW),b.bindBuffer(b.ARRAY_BUFFER,c.clipBoundsVbo),b.bufferData(b.ARRAY_BUFFER,a.areaClipBounds,b.DYNAMIC_DRAW),b.bindBuffer(b.ARRAY_BUFFER,c.gradYVbo),b.bufferData(b.ARRAY_BUFFER,a.areaGradY,b.DYNAMIC_DRAW),b.bindVertexArray(null)),d&&a.segCount>0&&(b.bindVertexArray(d.vao),b.bindBuffer(b.ARRAY_BUFFER,d.pointsVbo),b.bufferData(b.ARRAY_BUFFER,a.segPoints,b.DYNAMIC_DRAW),b.bindBuffer(b.ARRAY_BUFFER,d.colorVbo),b.bufferData(b.ARRAY_BUFFER,a.segColor,b.DYNAMIC_DRAW),b.bindBuffer(b.ARRAY_BUFFER,d.styleVbo),b.bufferData(b.ARRAY_BUFFER,a.segStyle,b.DYNAMIC_DRAW),b.bindBuffer(b.ARRAY_BUFFER,d.groupVbo),b.bufferData(b.ARRAY_BUFFER,a.segGroup,b.DYNAMIC_DRAW),b.bindBuffer(b.ARRAY_BUFFER,d.clipBoundsVbo),b.bufferData(b.ARRAY_BUFFER,a.segClipBounds,b.DYNAMIC_DRAW),b.bindVertexArray(null)),e&&a.pointCount>0&&(b.bindVertexArray(e.vao),b.bindBuffer(b.ARRAY_BUFFER,e.posRadRotVbo),b.bufferData(b.ARRAY_BUFFER,a.pointPosRadRot,b.DYNAMIC_DRAW),b.bindBuffer(b.ARRAY_BUFFER,e.fillVbo),b.bufferData(b.ARRAY_BUFFER,a.pointFill,b.DYNAMIC_DRAW),b.bindBuffer(b.ARRAY_BUFFER,e.strokeVbo),b.bufferData(b.ARRAY_BUFFER,a.pointStroke,b.DYNAMIC_DRAW),b.bindBuffer(b.ARRAY_BUFFER,e.symbolVbo),b.bufferData(b.ARRAY_BUFFER,a.pointSymbol,b.DYNAMIC_DRAW),b.bindBuffer(b.ARRAY_BUFFER,e.groupVbo),b.bufferData(b.ARRAY_BUFFER,a.pointGroup,b.DYNAMIC_DRAW),b.bindVertexArray(null)),n.call(this),!0}function r(a){return this.isAvailable&&q.call(this,a(f.r))}function s(a){a.renderGroupedLineBuffers=r,a.drawModes.line=n,a.releaseResources((b,c)=>{a.lineArea&&(b.deleteBuffer(a.lineArea.quadVbo),b.deleteBuffer(a.lineArea.topVbo),b.deleteBuffer(a.lineArea.botAlphaVbo),b.deleteBuffer(a.lineArea.colorVbo),b.deleteBuffer(a.lineArea.groupVbo),b.deleteBuffer(a.lineArea.clipBoundsVbo),b.deleteBuffer(a.lineArea.gradYVbo),b.deleteVertexArray(a.lineArea.vao),c&&b.deleteProgram(a.lineArea.program)),a.lineSeg&&(b.deleteBuffer(a.lineSeg.quadVbo),b.deleteBuffer(a.lineSeg.pointsVbo),b.deleteBuffer(a.lineSeg.colorVbo),b.deleteBuffer(a.lineSeg.styleVbo),b.deleteBuffer(a.lineSeg.groupVbo),b.deleteBuffer(a.lineSeg.clipBoundsVbo),b.deleteVertexArray(a.lineSeg.vao),c&&b.deleteProgram(a.lineSeg.program))})}a.s(["i",0,q,"n",0,p,"r",0,s,"t",0,n],43981);var t=a.i(573160),u=a.i(787198),v=a.i(525127),w=[-1e6,-1e6,1e6,1e6];function x(a){if(!a)return[0,0];let b=a.trim().split(/[\s,]+/).map(a=>Number.parseFloat(a)).filter(a=>Number.isFinite(a)&&a>=0);return 0===b.length?[0,0]:1===b.length?[b[0],b[0]]:[b[0],b[1]]}function y(a,b,c){let d="string"==typeof b?(0,v.n)(b):b,e=[],f=[],g=a[0].x,h=a[0].y,i=0;return(0,u.Y)().x(a=>a.x).y(a=>a.y).curve(d).context({moveTo(a,b){g=a,h=b,e.push({x:a,y:b})},lineTo(a,b){g=a,h=b,e.push({x:a,y:b})},bezierCurveTo(a,b,d,j,k,l){let m=g,n=h,o=Math.hypot(k-m,l-n),p=c?.[i]??Math.min(16,Math.max(4,Math.ceil(o/8)));f.push(p),i++;for(let c=1;c<=p;c++){let f=c/p,g=1-f,h=g*g,i=f*f;e.push({x:h*g*m+3*h*f*a+3*g*i*d+i*f*k,y:h*g*n+3*h*f*b+3*g*i*j+i*f*l})}g=k,h=l}})(a),{pts:e.length>=2?e:a.map(a=>({x:a.x,y:a.y})),spanSteps:f}}function z(a,b,d){let e=1/0,f=-1/0,g=1/0,h=-1/0;for(let b of a.points)b.defined&&(Number.isFinite(b.py)&&(b.py<e&&(e=b.py),b.py>f&&(f=b.py)),d&&Number.isFinite(b.py0)&&(b.py0<e&&(e=b.py0),b.py0>f&&(f=b.py0)),Number.isFinite(b.px)&&(b.px<g&&(g=b.px),b.px>h&&(h=b.px)));let i=(0,c.o)("y",Number.isFinite(e)?e:0,Number.isFinite(f)?f:b.innerHeight,b);return i.isPartial||i.isFullMatch?i:(0,c.o)("x",Number.isFinite(g)?g:0,Number.isFinite(h)?h:b.innerWidth,b)}function A(a,b){return"y"===a?[-1e6,b.start,1e6,b.end]:[b.start,-1e6,b.end,1e6]}function B(a){return a>0?[Math.min(.65,1.9*a),.02]:[0,0]}function C(a,b,c){if(!c.axis||!c.interval)return!0;if("y"===c.axis){let d=Math.min(a.py,b.py,a.py0,b.py0);return Math.max(a.py,b.py,a.py0,b.py0)>=c.interval.start&&d<=c.interval.end}let d=Math.min(a.px,b.px);return Math.max(a.px,b.px)>=c.interval.start&&d<=c.interval.end}function D(a,b,c){if(!c.axis||!c.interval)return!0;let d=.5*c.strokeWidth+2;if("y"===c.axis){let e=Math.min(a.py,b.py)-d;return Math.max(a.py,b.py)+d>=c.interval.start&&e<=c.interval.end}let e=Math.min(a.px,b.px)-d;return Math.max(a.px,b.px)+d>=c.interval.start&&e<=c.interval.end}var E="http://www.w3.org/2000/svg";function F(a){for(let b=1;b<a.length;b++)if(a[b].px<a[b-1].px)return!1;return!0}function G(a,b,c=!1){let d=0,e=a.length;for(;d<e;){let f=Math.trunc((d+e)/2);a[f].px<b||c&&a[f].px===b?d=f+1:e=f}return d}function H(a){return a.threshold.style.strokeWidth??a.borderWidth}function I(a){return{target:"linePoint",category:"item",id:a.id,data:{id:a.id,seriesId:a.seriesId,x:a.xValue,y:a.yValue,value:a.yValue,index:a.globalIndex,pointIndex:a.pointIndex,count:a.totalPoints,total:a.totalPoints,color:a.color,position:{x:a.px,y:a.py},threshold:a.threshold,datum:a.raw}}}var J=(0,b.t)({createWebGL2ChartSurface:()=>M,installLineRenderer:()=>L});function K(a,b,h={}){if(!this.isAvailable)return!1;let i=function(a,b,c,d,e){let f=c.renderAreas??!!(a.enableArea||a.stacked||b.scaleConfig.y.stacked),g=!1!==c.renderLines,h=!1!==c.renderPoints,{totalDefined:i,visiblePoints:j}=function(a,b){let c=0,d=0;for(let e of a.series)for(let a of e.points)a.defined&&Number.isFinite(a.px)&&Number.isFinite(a.py)&&(c++,b&&a.radius>0&&d++);return{totalDefined:c,visiblePoints:d}}(a,h),k=new Map,{runs:l,areaCount:m,segCount:n}=f||g?function(a,b,c,d,e){let f=[],g=0,h=0;for(let i=0;i<a.series.length;i++){let j=a.series[i],{areaBands:k,lineBands:l}=function(a,b){let c=z(a,b,!1),d=c.isPartial||c.isFullMatch?z(a,b,!0):c,e=b.markers.find(a=>a.condition&&("item"===a.matchScope||"function"==typeof a.condition)),f=!!(a.hasThresholdMatches&&e),g=[],[h,i]=B(a.areaOpacity);if(d.isPartial){for(let b of d.baseIntervals)g.push({color:a.color,topAlpha:h,botAlpha:i,clipBounds:A(d.axis,b),axis:d.axis,interval:b});for(let b of d.overlays){let c=b.style.fill||b.style.color||a.color,[e,f]=B(b.style.opacity??a.areaOpacity);for(let a of b.intervals)g.push({color:c,topAlpha:e,botAlpha:f,clipBounds:A(d.axis,a),axis:d.axis,interval:a})}}else{let b=d.isFullMatch?d.overlays[d.overlays.length-1]:void 0,c=b?b.style.fill||b.style.color||a.color:f&&e&&(e.matchStyle?.color||e.matchStyle?.stroke)||a.color,[h,i]=B(b?.style.opacity??a.areaOpacity);g.push({color:c,topAlpha:h,botAlpha:i,clipBounds:w,axis:null,interval:null})}let j=[],[k,l]=x(a.strokeDasharray);if(c.isPartial){for(let b of c.baseIntervals)j.push({color:a.color,strokeWidth:a.strokeWidth,strokeOpacity:1,dashLen:k,gapLen:l,clipBounds:A(c.axis,b),axis:c.axis,interval:b});for(let b of c.overlays){let[d,e]=x(b.style.strokeDasharray??a.strokeDasharray);for(let f of b.intervals)j.push({color:b.style.stroke||b.style.color||a.color,strokeWidth:b.style.strokeWidth??a.strokeWidth,strokeOpacity:b.style.opacity??1,dashLen:d,gapLen:e,clipBounds:A(c.axis,f),axis:c.axis,interval:f})}}else{let b=c.isFullMatch?c.overlays[c.overlays.length-1]:void 0,d=a.color,g=a.strokeWidth,h=a.strokeDasharray,i=1;b?(d=b.style.stroke||b.style.color||a.color,g=b.style.strokeWidth??a.strokeWidth,h=b.style.strokeDasharray??a.strokeDasharray,i=b.style.opacity??1):f&&e&&(d=e.matchStyle?.stroke||e.matchStyle?.color||e.stroke||"#ef4444",g=e.matchStyle?.strokeWidth??a.strokeWidth,h=e.matchStyle?.strokeDasharray??a.strokeDasharray,i=e.matchStyle?.opacity??1);let[k,l]=x(h);j.push({color:d,strokeWidth:g,strokeOpacity:i,dashLen:k,gapLen:l,clipBounds:w,axis:null,interval:null})}return{areaBands:g,lineBands:j}}(j,b),m=function(a,b){let c=[];if(b){let b=a.filter(a=>a.defined&&Number.isFinite(a.px)&&Number.isFinite(a.py));return b.length>0&&c.push(b),c}let d=[];for(let b of a)b.defined&&Number.isFinite(b.px)&&Number.isFinite(b.py)?d.push(b):d.length>0&&(c.push(d),d=[]);return d.length>0&&c.push(d),c}(j.points,a.connectNulls),n=[],o=1/0,p=-1/0;for(let b of m){if(b.length<2)continue;let d=function(a,b,c){let d=a.map(a=>({px:a.px,py:a.py,py0:Number.isFinite(a.py0)?a.py0:a.py}));return d.length<2||"linear"===b?d:"step"===b||"stepAfter"===b||"stepBefore"===b?function(a,b){let c=[a[0]];for(let d=0;d<a.length-1;d++){let e=a[d],f=a[d+1];if("stepAfter"===b)c.push({...e,px:f.px},f);else if("stepBefore"===b)c.push({...f,px:e.px},f);else{let a=(e.px+f.px)*.5;c.push({...e,px:a},{...f,px:a})}}return"step"===b&&c.push(a[a.length-1]),c}(d,b):c&&d.length>=3?function(a,b){let c=y(a.map(a=>({x:a.px,y:a.py})),b),d=a[0].py0;if(a.every(a=>1e-4>=Math.abs(a.py0-d)))return c.pts.map(a=>({px:a.x,py:a.y,py0:d}));let e=y(a.map(a=>({x:a.px,y:a.py0})),b,c.spanSteps),f=e.pts.length===c.pts.length;return c.pts.map((a,b)=>({px:a.x,py:a.y,py0:f?e.pts[b].y:function(a,b){if(0===a.length)return 0;if(b<=a[0].x)return a[0].y;for(let c=1;c<a.length;c++){let d=a[c-1],e=a[c];if(b<=e.x){let a=e.x-d.x;if(1e-6>=Math.abs(a))return e.y;let c=(b-d.x)/a;return d.y+(e.y-d.y)*c}}return a[a.length-1].y}(e.pts,a.x)}))}(d,b):d}(b,a.curve,c);if(!(d.length<2))for(let a of(n.push(d),d))a.py<o&&(o=a.py),a.py>p&&(p=a.py),a.py0<o&&(o=a.py0),a.py0>p&&(p=a.py0)}let q=Number.isFinite(o)?o:0,r=Number.isFinite(p)&&p-q>1e-4?p:q+1;for(let a of n){if(d)for(let b of k)for(let c=0;c<a.length-1;c++)C(a[c],a[c+1],b)&&g++;if(e)for(let b of l)for(let c=0;c<a.length-1;c++)D(a[c],a[c+1],b)&&h++;f.push({verts:a,groupId:i,gradMinY:q,gradMaxY:r,areaBands:k,lineBands:l})}}return{runs:f,areaCount:g,segCount:h}}(a,b,i<=1500,f,g):{runs:[],areaCount:0,segCount:0},o=new Float32Array(4*m),p=new Float32Array(4*m),q=new Float32Array(4*m),r=new Float32Array(m),s=new Float32Array(4*m),t=new Float32Array(2*m),u=new Float32Array(4*n),v=new Float32Array(4*n),E=new Float32Array(4*n),F=new Float32Array(n),G=new Float32Array(4*n),H=0,I=0;for(let a of l){let b=a.verts;if(f)for(let c of a.areaBands){let e=d(c.color,k,1);for(let d=0;d<b.length-1;d++){let f=b[d],g=b[d+1];if(!C(f,g,c))continue;let h=4*H,i=2*H;o[h]=f.px,o[h+1]=f.py,o[h+2]=g.px,o[h+3]=g.py,p[h]=f.py0,p[h+1]=g.py0,p[h+2]=c.topAlpha,p[h+3]=c.botAlpha,q[h]=e[0],q[h+1]=e[1],q[h+2]=e[2],q[h+3]=e[3],s[h]=c.clipBounds[0],s[h+1]=c.clipBounds[1],s[h+2]=c.clipBounds[2],s[h+3]=c.clipBounds[3],t[i]=a.gradMinY,t[i+1]=a.gradMaxY,r[H]=a.groupId,H++}}if(g)for(let c of a.lineBands){let e=d(c.color,k,c.strokeOpacity),f=0;for(let d=0;d<b.length-1;d++){let g=b[d],h=b[d+1],i=Math.hypot(h.px-g.px,h.py-g.py);if(D(g,h,c)){let b=4*I;u[b]=g.px,u[b+1]=g.py,u[b+2]=h.px,u[b+3]=h.py,v[b]=e[0],v[b+1]=e[1],v[b+2]=e[2],v[b+3]=e[3],E[b]=c.strokeWidth,E[b+1]=c.dashLen,E[b+2]=c.gapLen,E[b+3]=f,G[b]=c.clipBounds[0],G[b+1]=c.clipBounds[1],G[b+2]=c.clipBounds[2],G[b+3]=c.clipBounds[3],F[I]=a.groupId,I++}f+=i}}}let J=h?j:0,{pointPosRadRot:K,pointFill:L,pointStroke:M,pointSymbol:N,pointGroup:O}=function(a,b,c,d,e,f){let g=new Float32Array(4*c),h=new Float32Array(4*c),i=new Float32Array(4*c),j=new Float32Array(c),k=new Float32Array(c);if(0===c)return{pointPosRadRot:g,pointFill:h,pointStroke:i,pointSymbol:j,pointGroup:k};let l=0;for(let c=0;c<a.series.length;c++)for(let m of a.series[c].points){if(!m.defined||m.radius<=0||!Number.isFinite(m.px)||!Number.isFinite(m.py))continue;let a=4*l;g[a]=m.px,g[a+1]=m.py,g[a+2]=m.radius,g[a+3]=0;let n=m.threshold.style.opacity??1,o=e(m.threshold.matched?m.color:b.theme.background,d,n);h[a]=o[0],h[a+1]=o[1],h[a+2]=o[2],h[a+3]=o[3];let p=e(m.threshold.style.stroke||m.color,d,n);i[a]=p[0],i[a+1]=p[1],i[a+2]=p[2],i[a+3]=p[3],j[l]=f[m.symbol]??0,k[l]=c,l++}return{pointPosRadRot:g,pointFill:h,pointStroke:i,pointSymbol:j,pointGroup:k}}(a,b,J,k,d,e);return{areaTop:o,areaBotAlpha:p,areaColor:q,areaGroup:r,areaClipBounds:s,areaGradY:t,areaCount:m,segPoints:u,segColor:v,segStyle:E,segGroup:F,segClipBounds:G,segCount:n,pointPosRadRot:K,pointFill:L,pointStroke:M,pointSymbol:N,pointGroup:O,pointCount:J,pointStrokeWidth:a.pointBorderWidth,groupNames:a.series.map(a=>a.id)}}(a,b,h,f.r,g.t);return!!q.call(this,i)&&(b.layerGroup.replaceChildren(),this.lastCount>0&&function(a,b,d){if(b.registerWebGLSelectionItem&&!1!==d.renderPoints)for(let d of a.series)(0,e.r)(b,d.points.filter(a=>a.defined&&a.radius>0),a=>a.id,I,a=>(0,e.n)("path",{d:(0,c.n)(a.symbol,a.px,a.py,a.radius)}),a=>({type:"point",label:`${a.seriesId} ${a.xValue}`,category:String(a.xValue)}))}(a,b,h),function(a,b,c,e,f){var g;let h,i,j,k,l,m;if(!1===b.isInteractive||0===a.series.length)return;let n=(c.enableSlices??a.enableSlices)&&a.series[0].points.length>0,o=n?(i=(g=b.innerWidth)/(h=a.series[0].points).length,j=h.every(a=>Number.isFinite(a.px))&&F(h),a=>{let b=j?G(h,a+i/2,!0)-1:h.length-1;for(;b>=0;b--){let c=(0,d.r)(h[b].px,g,i);if(a>=c.left&&a<=c.left+c.width)return b;if(j&&a>c.left+c.width)break}return -1}):void 0,p=!1===c.renderPoints?void 0:(k=0,l=a.series.map(({points:a})=>{let b=a.filter(a=>a.defined&&a.radius>0&&Number.isFinite(a.px)&&Number.isFinite(a.py)),c=b.reduce((a,b)=>Math.max(a,1.12*b.radius+2*H(b)),0),d=k;return k+=b.length,{points:b,sorted:F(b),maxHitR:c,firstIndex:d}}),m=(0,t.t)(),(a,b,c)=>{for(let d=l.length-1;d>=0;d--){let{points:e,sorted:f,maxHitR:g,firstIndex:h}=l[d],i=g+2.24*!!c,j=f?G(e,a-i):0,k=f?G(e,a+i,!0):e.length;for(let d=k-1;d>=j;d--){let f=e[d],g=f.radius+2*(f===c);if(m(f.symbol,g,H(f),a-f.px,b-f.py))return{point:f,gpuIndex:h+d}}}return null});if(!p&&!o)return;let q=n?(0,d.n)(a,b):null,r=document.createElementNS(E,"rect");r.setAttribute("class","mc-line-webgl-hit"),r.setAttribute("x","0"),r.setAttribute("y","0"),r.setAttribute("width",String(Math.max(0,b.innerWidth))),r.setAttribute("height",String(Math.max(0,b.innerHeight))),r.setAttribute("fill","transparent"),b.layerGroup.appendChild(r);let s=document.createElementNS(E,"path");s.setAttribute("class","mc-line-webgl-highlight"),s.setAttribute("pointer-events","none"),s.setAttribute("display","none"),b.layerGroup.appendChild(s);let u=null,v,w=a=>{let{x:d,y:f}=e(a,b),g=o?.(d)??-1,h=g<0||c.pointsAboveSlices?p?.(d,f,u):null;return{slice:h?-1:g,point:h?.point??null,gpuIndex:h?.gpuIndex??-1}};b.registerEventTargetResolver?.(r,b=>{if("number"!=typeof b.clientX)return null;let{point:c,slice:e}=w(b);return c?I(c):e>=0?(0,d.t)(a,e):null});let x=()=>{u=null,v=-1,s.setAttribute("display","none"),s.removeAttribute("data-series-id"),s.removeAttribute("data-point-index"),q?.hide(),r.style.cursor="default",b.hideTooltip()};r.addEventListener("mousemove",c=>{let{point:e,slice:g,gpuIndex:h}=w(c);(e!==u||g!==v)&&(x(),u=e,v=g,f(h),e?((0,d.o)(s,e,e.radius+2),s.setAttribute("fill",e.color),s.setAttribute("stroke",e.threshold.style.stroke||e.color),s.setAttribute("stroke-width",String(H(e))),s.setAttribute("opacity",String(e.threshold.style.opacity??1)),e.threshold.style.strokeDasharray?s.setAttribute("stroke-dasharray",e.threshold.style.strokeDasharray):s.removeAttribute("stroke-dasharray"),s.setAttribute("data-series-id",e.seriesId),s.setAttribute("data-point-index",String(e.pointIndex)),s.removeAttribute("display"),r.style.cursor="pointer",(0,d.s)(e,s,b,c)):g>=0&&q&&(r.style.cursor="crosshair",(0,d.i)(a,g,b,c,q)))}),r.addEventListener("mouseleave",()=>{x(),f(-1)})}(a,b,h,e.i,a=>this.setMarkHover(a,-1)),!0)}function L(a){a.renderLineLayer=K}var M=(0,f.i)(g.r,s,L);a.s(["n",0,J,"t",0,L],617278)}]);