/* I — насыщенность 0…1, T — время, A и K — возраст и сила волны от касания, M — дыхание, поток, волны,
   E — живость: 1 на экране перед стартом, 0 в остальных местах */
export const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}';
export const FRAGMENT = `precision highp float;uniform vec2 R,C;uniform float Z,T,I,A,K,S,E;uniform vec3 M;uniform vec3 c0,c1,c2,c3,h0,h1,h2,B;
float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
vec3 core(float i){return i<.35?mix(c0,c1,i/.35):i<.7?mix(c1,c2,(i-.35)/.35):mix(c2,c3,(i-.7)/.3);}
vec3 halo(float i){return i<.5?mix(h0,h1,i*2.):mix(h1,h2,i*2.-1.);}
void main(){vec2 p=(gl_FragCoord.xy-C)/Z;float e=E*(1.-.6*I);
 vec2 q=vec2(N(p*2.+vec2(0,T*.26)),N(p*2.+vec2(5.2,-T*.22)))-.5;
 float r=length(p+q*(.07+.09*I+.09*e)*mix(.3,1.,M.y)),w=exp(-A*1.9)*K,ring=exp(-pow((length(p)-A*.62)*7.,2.))*w;
 float Q=S*mix(.27,.37,I)*(1.+M.x*(.06-.02*I+.05*e)*sin(T*.8))*(1.+w*.07)*mix(1.,.86,M.z),d=r/Q;
 float so=mix(.72,.32,I),a=1.-smoothstep(1.-so,1.+so*.75,d),g=exp(-pow(max(d-.55,0.)*mix(.95,.72,I),2.)*1.35);
 vec2 f=p*2.6+q*(1.+1.2*I);float n1=N(f+vec2(T*.17,-T*.24)),n2=N(f*1.3+vec2(-T*.21,T*.14)+9.);
 vec3 co=mix(core(I),core(max(I-.32,0.)),smoothstep(.35,.8,n1)*.75);co=mix(co,core(min(I+.22,1.)),smoothstep(.45,.85,n2)*.7);co=mix(co,halo(min(I+.3,1.)),smoothstep(.55,.95,n1*n2*1.9)*.3*smoothstep(.35,1.,d));
 vec3 ha=mix(halo(I),halo(max(I-.35,0.)),smoothstep(.3,.8,n2)*.6);
 float fl=min(M.y,1.);co=mix(mix(core(I),core(max(I-.28,0.)),smoothstep(0.,1.,p.y/Q*.5+.35)*.55),co,fl);ha=mix(halo(I),ha,fl);
 float v=.5+.5*sin(length(p)*mix(16.,34.,I)-T*1.5);v*=v;g=mix(g,g*mix(.62,1.,v)+v*.24*(.35+I)*smoothstep(1.,1.25,d)*exp(-max(d-1.,0.)*.85),M.z);
 vec3 o=mix(B,ha,clamp(g*mix(.72,.96,I),0.,1.));o=mix(o,co,a);o=mix(o,core(min(I+.25,1.)),clamp(ring*.75,0.,.8));
 o+=(H(gl_FragCoord.xy+fract(T))-.5)*.014;gl_FragColor=vec4(o,1);}`;
