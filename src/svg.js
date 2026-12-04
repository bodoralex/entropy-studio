/* Canvas 2D command recorder for built-in vector generators. Geometry stays editable. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const identity = [1,0,0,1,0,0];
  const number = value => String(Math.round(value*1e5)/1e5);
  const coords = (...values) => values.map(number).join(' ');
  function hex(value) {
    if (!/^#[a-f\d]{6}$/i.test(value)) throw Error('SVG requires six-digit hex colors.');
    return value;
  }
  class Brush {
    constructor(id,tag,attributes) {this.id=id;this.tag=tag;this.attributes=attributes;this.stops=[];}
    addColorStop(offset,color) {
      if(!Number.isFinite(offset)||offset<0||offset>1)throw Error('Invalid gradient position.');
      this.stops.push([offset,hex(color)]);
    }
    markup() {
      const stops=this.stops.slice().sort((a,b)=>a[0]-b[0]).map(([p,c])=>'<stop offset="'+number(p)+'" stop-color="'+c+'"/>').join('');
      return '<'+this.tag+' id="'+this.id+'" gradientUnits="userSpaceOnUse" '+this.attributes+'>'+stops+'</'+this.tag+'>';
    }
  }
  class VectorRecorder {
    constructor() {
      this.strokeStyle=this.fillStyle='#000000';this.lineWidth=1;this.lineCap='butt';
      this.lineJoin='miter';this.globalAlpha=1;this.matrix=identity;this.stack=[];
      this.elements=[];this.brushes=[];this.lastMatrix=null;this.beginPath();
    }
    save() {
      const {matrix,strokeStyle,fillStyle,lineWidth,lineCap,lineJoin,globalAlpha}=this;
      this.stack.push({matrix,strokeStyle,fillStyle,lineWidth,lineCap,lineJoin,globalAlpha});
    }
    restore() {if (this.stack.length) Object.assign(this,this.stack.pop());}
    transform(a,b,c,d,e,f) {
      const [A,B,C,D,E,F]=this.matrix;
      this.matrix=[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*e+C*f+E,B*e+D*f+F];
    }
    translate(x,y) {this.transform(1,0,0,1,x,y);}
    scale(x,y) {this.transform(x,0,0,y,0,0);}
    rotate(angle) {const c=Math.cos(angle),s=Math.sin(angle);this.transform(c,s,-s,c,0,0);}
    createLinearGradient(x1,y1,x2,y2) {
      return this.brush('linearGradient','x1="'+number(x1)+'" y1="'+number(y1)+'" x2="'+number(x2)+'" y2="'+number(y2)+'"');
    }
    createRadialGradient(fx,fy,fr,cx,cy,r) {
      return this.brush('radialGradient','fx="'+number(fx)+'" fy="'+number(fy)+'" fr="'+number(fr)+'" cx="'+number(cx)+'" cy="'+number(cy)+'" r="'+number(r)+'"');
    }
    brush(tag,attributes) {
      const result=new Brush('g'+this.brushes.length,tag,attributes);
      this.brushes.push(result);return result;
    }
    beginPath() {this.path=[];this.hasPoint=false;}
    moveTo(x,y) {this.path.push('M'+coords(x,y));this.hasPoint=true;}
    lineTo(x,y) {if(this.hasPoint)this.path.push('L'+coords(x,y));else this.moveTo(x,y);}
    quadraticCurveTo(x1,y1,x,y) {if(!this.hasPoint)this.moveTo(x1,y1);this.path.push('Q'+coords(x1,y1,x,y));}
    bezierCurveTo(x1,y1,x2,y2,x,y) {if(!this.hasPoint)this.moveTo(x1,y1);this.path.push('C'+coords(x1,y1,x2,y2,x,y));}
    closePath() {if(this.hasPoint)this.path.push('Z');}
    arc(x,y,r,start,end,ccw=false) {this.ellipse(x,y,r,r,0,start,end,ccw);}
    ellipse(x,y,rx,ry,angle,start,end,ccw=false) {
      const ca=Math.cos(angle),sa=Math.sin(angle);
      const point=t=>[x+rx*Math.cos(t)*ca-ry*Math.sin(t)*sa,y+rx*Math.cos(t)*sa+ry*Math.sin(t)*ca];
      let sweep=end-start;
      if(!ccw&&sweep>=TAU)sweep=TAU;
      else if(ccw&&sweep<=-TAU)sweep=-TAU;
      else {sweep%=TAU;if(ccw&&sweep>0)sweep-=TAU;if(!ccw&&sweep<0)sweep+=TAU;}
      this.lineTo(...point(start));
      const count=Math.ceil(Math.abs(sweep)/Math.PI);
      for(let i=1;i<=count;i++){
        this.path.push('A'+coords(rx,ry,angle*180/Math.PI,0,ccw?0:1,...point(start+sweep*i/count)));
      }
    }
    paint(value) {return value instanceof Brush ? 'url(#'+value.id+')' : hex(value);}
    append(markup) {
      if(this.lastMatrix!==this.matrix){
        if(this.lastMatrix)this.elements.push('</g>');
        this.elements.push('<g transform="matrix('+coords(...this.matrix)+')">');this.lastMatrix=this.matrix;
      }
      this.elements.push(markup);
    }
    fillRect(x,y,w,h) {
      this.append('<rect x="'+number(x)+'" y="'+number(y)+'" width="'+number(w)+'" height="'+number(h)+'" fill="'+this.paint(this.fillStyle)+'" opacity="'+number(this.globalAlpha)+'"/>');
    }
    fill() {
      if(this.hasPoint)this.append('<path d="'+this.path.join('')+'" fill="'+this.paint(this.fillStyle)+'" opacity="'+number(this.globalAlpha)+'"/>');
    }
    stroke() {
      if(this.hasPoint)this.append('<path d="'+this.path.join('')+'" fill="none" stroke="'+this.paint(this.strokeStyle)+'" stroke-width="'+number(this.lineWidth)+'" stroke-linecap="'+this.lineCap+'" stroke-linejoin="'+this.lineJoin+'" opacity="'+number(this.globalAlpha)+'"/>');
    }
    file(w,h) {
      return new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><defs>',
        this.brushes.map(b=>b.markup()).join(''),'</defs>',this.elements.join(''),this.lastMatrix?'</g>':'','</svg>'],{type:'image/svg+xml'});
    }
  }
  globalThis.supportsStudioSVG = project => globalThis.EntropyGenerators.some(g=>g.id===project?.generator && g.supportsSVG===true);
  globalThis.renderStudioSVG = (project,width,height,options={}) => {
    const state=StudioModel.validate(project);
    if(!supportsStudioSVG(state))throw new Error('This generator produces raster output.');
    if(![width,height].every(x=>Number.isSafeInteger(x)&&x>=1&&x<=32768)||Math.max(width,height)/Math.min(width,height)>8)
      throw new RangeError('SVG dimensions must be 1–32768 pixels with a maximum aspect ratio of 8:1.');
    const gen=globalThis.EntropyGenerators.find(g=>g.id===state.generator);
    const recorder=new VectorRecorder();
    gen.render(recorder,width,height,state.params,state.seed,StudioModel.colors(state),options);
    return recorder.file(width,height);
  };
})();
