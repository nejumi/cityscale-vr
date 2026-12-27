// Transfer the current car's forward direction once, rather than attaching
// point lights to individual cars. vec4(0) disables the cones in every view.
export function updateHeadlights(target, v, night) {
  if (v?.kind !== 'car' || night < 0.001) return target.set(0, 0, 0, 0)
  return target.set(v.x, v.z, -Math.sin(v.yaw), -Math.cos(v.yaw))
}

// Shared by the dome, reflected windows and the water. The disc and halo
// use angular distance so both eyes agree and the moon stays at infinity.
export const moonlight = `
 const vec3 luna=normalize(vec3(.8675203,.33366165,-.36917377));
 vec3 moon(vec3 dir){
    vec3 dp=dir-luna;
    float q=dot(dp,dp);
    if(q>.18)return vec3(0.);
    float r=sqrt(q);
    float halo=(1.-smoothstep(.11,.418,r))/(1.+209.*q);
    vec3 light=vec3(.239,.304,.416)*halo;
    if(r<.028){
      vec2 st=vec2(dot(dp,vec3(.3915,0.,.9202)),dp.y*1.061)/.024;
      float rim=clamp(1.-dot(st,st),0.,1.);
      vec2 offset=st-vec2(-.08,.15);
      float shade=1.-.14*(1.-smoothstep(.68,.78,length(offset)));
      vec2 grain=st*vec2(9.,12.);
      float fleck=sin(grain.x+sin(grain.y))*sin(grain.y+sin(grain.x*1.6));
      float mask=1.-smoothstep(.0228,.0243,r);
      light+=vec3(.875,.819,.672)*mask*shade*(.68+.31*sqrt(rim)+.113*fleck);
    }
    return light;
 }`

// The city batch carries a three-way road orientation in its existing
// material byte. Place the pool under that street's actual lamp. The same
// expression works for a full pavement or its distant replacement.
export const poolLighting = `
  if(night>.001){
    if(p.x>417.8&&p.x<428.2&&abs(p.z-102.)<5.2&&p.y>3.3){
       float beam=.346+.319*smoothstep(8.,29.,p.y);
       color+=vec3(.98,.826,.611)*beam*night*base;
    }
    if(roadType>=0.&&roadType<9.){
      vec2 st=p.xz-24.*floor(p.xz/24.+.5);
      float alignment=mod(roadType,3.);
      vec2 delta=st-(alignment<.5?vec2(-5.,4.5):alignment<1.5?vec2(-4.5,-5.):vec2(0.));
      float lit=1./(1.+.037*dot(delta,delta));
      float edge=1.-smoothstep(9.6,12.,max(abs(st.x),abs(st.y)));
      float amount=.127+(.97*lit*lit+.44*lit)*edge*(alignment>1.5?.724:1.);
      color+=vec3(1.,.796,.529)*amount*base*night;
    }else if(p.y>.048&&p.y<=.082&&(k==0.||k==18.||k==19.)){
      color+=vec3(.38,.367,.29)*base*night;
    }
    if(dist<44.&&p.y<3.8&&dot(headlamps.zw,headlamps.zw)>.5){
      vec2 off=p.xz-headlamps.xy;
      float front=dot(off,headlamps.zw);
      if(front>1.8&&front<39.){
        float h=abs(dot(off,vec2(headlamps.w,-headlamps.z)));
        float beam=1.-smoothstep(.25,1.,abs(h-.78-.038*front)/(.65+.248*front));
        float fade=smoothstep(1.8,5.,front)*(1.-smoothstep(12.,39.,front));
        float cut=1.-smoothstep(.64,1.38,p.y+.012*front);
        color+=vec3(1.,.967,.867)*base*night*beam*fade*cut*.861;
      }
    }
  }`
