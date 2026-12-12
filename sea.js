const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
function paint(){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=devicePixelRatio;canvas.width=w*d;canvas.height=h*d;c.scale(d*w/560,d*h/420);
 let seed=53;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 function path(points,fill,stroke,width=1){c.beginPath();for(const p of points){const [method,...args]=p;c[method](...args)}if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
 c.fillStyle='#e7e2c6';c.fillRect(0,0,560,420);
 c.beginPath();c.arc(398,109,49,0,7);c.fillStyle='#dda157';c.fill();
 for(let i=0;i<65;i++){let x=rand()*560,y=54+rand()*137;path([['moveTo',x,y],['lineTo',x+5+rand()*49,y]],null,'#abae8f',.6)}
 for(const [x,y] of [[100,121],[132,112],[442,80]])path([['moveTo',x-8,y-3],['quadraticCurveTo',x-2,y-3,x,y+2],['quadraticCurveTo',x+4,y-4,x+9,y-5]],null,'#496159',1.6);
 function waves(y,amp,color,phase){const f=x=>y+amp*Math.sin(x/47+phase)+amp*.46*Math.sin(x/22+phase);c.beginPath();c.moveTo(-2,430);for(let x=-2;x<=564;x+=2)c.lineTo(x,f(x));c.lineTo(564,430);c.fillStyle=color;c.fill();
 for(let i=0;i<160;i++){let x=rand()*560,off=3+rand()*67,len=4+rand()*34;c.beginPath();c.moveTo(x,f(x)+off);for(let k=2;k<len;k+=2)c.lineTo(x+k,f(x+k)+off);c.strokeStyle=i%3?'#e9e6c47a':'#214e4955';c.lineWidth=.8;c.stroke()}}
 waves(190,7,'#96b4a0',1);waves(214,12,'#6c9f91',2);waves(250,16,'#498a7f',0);
 c.save();c.translate(271,226);c.rotate(.56);c.lineJoin='round';
 path([['moveTo',-15,-110],['lineTo',15,-110],['lineTo',15,-66],['bezierCurveTo',16,-52,43,-49,45,-25],['lineTo',47,66],['quadraticCurveTo',47,81,32,84],['lineTo',-30,84],['quadraticCurveTo',-46,83,-46,68],['lineTo',-45,-25],['bezierCurveTo',-44,-49,-16,-54,-15,-66],['closePath']],'#a2c7ab','#28594f',3);
 path([['moveTo',-24,-21],['quadraticCurveTo',-5,-32,23,-20],['lineTo',26,60],['quadraticCurveTo',4,52,-23,65],['closePath']],'#e8d7a3','#96875c',2);
 for(let i=0;i<7;i++)path([['moveTo',-17,-9+i*8],['quadraticCurveTo',-4,-14+i*8,10+(i%3)*3,-11+i*8]],null,'#9b926f',1.2);
 path([['moveTo',-36,57],['lineTo',-35,-24],['quadraticCurveTo',-35,-39,-21,-46]],null,'#e5edd2',4);
 c.fillStyle='#aa7851';c.strokeStyle='#535c49';c.lineWidth=2;c.fillRect(-14,-125,28,22);c.strokeRect(-14,-125,28,22);
 for(let i=0;i<28;i++){c.fillStyle='#785e48';c.fillRect(-12+24*rand(),-123+17*rand(),2,1)}
 c.fillStyle='#a9c9ac';c.fillRect(-19,-110,38,10);c.strokeRect(-19,-110,38,10);c.restore();
 waves(290,18,'#397d72',2);waves(332,17,'#28675f',4);waves(382,13,'#20594f',1);
 for(let i=0;i<23000;i++){c.fillStyle=i%2?'#fff9d821':'#273d3820';c.fillRect(rand()*560,rand()*420,1,1)}
}
new ResizeObserver(paint).observe(canvas);
