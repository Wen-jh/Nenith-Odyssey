// Rows follow the eight directions clockwise from south. The second sheet
// samples one full stride at 0, 1/4, 1/2 and 3/4 for each hunter.
for(const moving of [false,true]){
 const cv=surface(1440,1120);switchC(cv);
 box(0,0,1440,1120,'#ffedc9');
 for(let n=0;n<4;n++)for(let k=0;k<8;k++){
   const a=moving?(k<4?2:1)*PI/4:k*PI/4,phase=(k%4)*PI/2;
   at(90+k*180,261+280*n,1.84);
   shadow(0,0,20,5);
   drawHunter(hunterRig(n,.4+phase*.08,{dx:sin(a),dy:cos(a),move:+moving,phase}));done()
 }
 emit(moving?'strides':'eight',cv)
}
