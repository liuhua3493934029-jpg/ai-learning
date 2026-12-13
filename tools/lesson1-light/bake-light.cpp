// Standalone asset processor. No renderer or OS-specific 3D dependencies.
// Build: c++ -std=c++17 -O3 bake-light.cpp -o bake-light
#include <algorithm>
#include <cstdio>
#include <cmath>
#include <vector>
#include <cstdint>
#include <array>
using namespace std;
struct V {
 float x=0,y=0,z=0;
 V operator+(V o)const{return {x+o.x,y+o.y,z+o.z};}
 V operator-(V o)const{return {x-o.x,y-o.y,z-o.z};}
 V operator*(float f)const{return {x*f,y*f,z*f};}
 float dot(V o) const{return x*o.x+y*o.y+z*o.z;}
 V cross(V o)const{return {y*o.z-z*o.y,z*o.x-x*o.z,x*o.y-y*o.x};}
 float sq()const{return dot(*this);}
 V unit()const{return *this*(1.f/sqrtf(max(sq(),1.e-16f)));}
 float get(int k)const{return k==0?x:k==1?y:z;}
};
struct Tri { V a,e1,e2,center; };
struct Node{ V lo={1000,1000,1000}, hi={-1000,-1000,-1000};int l=0,r=0,first=0,last=0;
 void grow(V p){lo={min(lo.x,p.x),min(lo.y,p.y),min(lo.z,p.z)};hi={max(hi.x,p.x),max(hi.y,p.y),max(hi.z,p.z)};}
};
vector<Tri> tris;vector<Node> nodes(1);
int build(int i,int j){
 Node n;
 for(int k=i;k<j;k++){auto &t=tris[k];n.grow(t.a);n.grow(t.a+t.e1);n.grow(t.a+t.e2);}
 if(j-i<8){n.first=i;n.last=j;}
 else{
  V d=n.hi-n.lo;int a=d.x>d.y?0:1;if(d.z>d.get(a))a=2;
  int mid=(i+j)/2;
  nth_element(tris.begin()+i,tris.begin()+mid,tris.begin()+j,[a](const Tri&u,const Tri&v){return u.center.get(a)<v.center.get(a);});
  n.l=build(i,mid);n.r=build(mid,j);
 }
 nodes.push_back(n);return int(nodes.size()-1);
}
float cast(V o,V d,V inv,float far,int id){
 auto &n=nodes[id];
 auto t0=n.lo-o,t1=n.hi-o;
 auto a=t0.x*inv.x,b=t1.x*inv.x,c=t0.y*inv.y,e=t1.y*inv.y,f=t0.z*inv.z,g=t1.z*inv.z;
 if(max(max(min(a,b),min(c,e)),max(.002f,min(f,g)))>min(min(max(a,b),max(c,e)),min(far,max(f,g))))return far;
 if(n.l)return cast(o,d,inv,cast(o,d,inv,far,n.l),n.r);
 for(int k=n.first;k<n.last;k++){
  auto &t=tris[k];auto p=d.cross(t.e2);float det=t.e1.dot(p);
  if(abs(det)<1.e-9f)continue;
  auto z=o-t.a;float u=z.dot(p)/det;if(u<0||u>1)continue;
  auto h=z.cross(t.e1);float v=d.dot(h)/det;if(v<0||u+v>1)continue;
  float dist=t.e2.dot(h)/det;if(dist>.002f&&dist<far)far=dist;
 }
 return far;
}
struct Vertex {int16_t p[3]; uint8_t rgba[4];uint16_t uv[2],pad;
 V vec()const{return {p[0]/128.f,p[1]/128.f,p[2]/128.f};}
};
static_assert(sizeof(Vertex)==16);
struct Group {uint32_t region,start,end,idx,count;};
enum {Other,Town,Workshop,Castle,Hall,Home,Ground};
int main(){
 uint32_t hdr[3];if(fread(hdr,4,3,stdin)!=3)return 1;
 vector<Group> gr(hdr[0]);vector<Vertex> vert(hdr[1]);vector<uint16_t> idx(hdr[2]);vector<V> norm(vert.size());
 if(fread(gr.data(),sizeof(Group),gr.size(),stdin)!=gr.size()||fread(vert.data(),sizeof(Vertex),vert.size(),stdin)!=vert.size()||fread(idx.data(),2,idx.size(),stdin)!=idx.size())return 2;
 for(auto g:gr){
  for(uint32_t t=g.idx;t<g.idx+g.count;t+=3){
    uint32_t i=g.start+idx[t],j=g.start+idx[t+1],k=g.start+idx[t+2];
    auto a=vert[i].vec(),b=vert[j].vec(),c=vert[k].vec();auto n=(b-a).cross(c-a);
    if(n.sq()<1.e-12f)continue;
    for(auto r:{i,j,k})norm[r]=norm[r]+n;
    tris.push_back({a,b-a,c-a,(a+b+c)*(1.f/3)});
  }
 }
 int root=build(0,tris.size());
 // Same low-discrepancy disk for each surface; never vary the result between runs.
 constexpr int count=32;array<V,count> dirs;
 for(int i=0;i<count;i++){float r=sqrtf((i+.5f)/count),a=(i+.25f)*2.39996323f;dirs[i]={r*cosf(a),r*sinf(a),sqrtf(1-r*r)};}
 for(auto g:gr){
  for(uint32_t i=g.start;i<g.end;i++){
   auto &v=vert[i];auto p=v.vec();auto n=norm[i].unit();if(n.sq()<.90f)continue;
   if(g.region==Ground&&(abs(p.x)>19||p.z<0||p.z>39))continue;
   auto s=(abs(n.y)<.92f?V{0,1,0}:V{1,0,0}).cross(n).unit(),q=n.cross(s);
   auto o=p+n*.024f;float range=g.region==Castle||g.region==Ground?2.6f:1.28f;
   float ao=0;
   for(auto h:dirs){
    auto d=s*h.x+q*h.y+n*h.z;
    auto r=cast(o,d,{1.f/(d.x+1.e-16f),1.f/(d.y+1.e-16f),1.f/(d.z+1.e-16f)},range,root);
    ao+=(range-r)/(range+2*r);
   }
   ao/=count;
   auto glow=[=](V c,V size){V u=p-c;return expf(-V{u.x/size.x,u.y/size.y,u.z/size.z}.sq());};
   float warm=0,sky=0,cool=0;
   switch(g.region){
    case Home:
     // Glow at the existing reading lamp and bounced western window light.
     warm=.36f*glow({1.17,1.79,6.17},{1.68,1.37,1.56})+.15f*glow({-.1f,.38f,7.24f},{2.84f,1.72f,1.18f});
     cool=.10f*clamp((2.1f-p.y)/3.4f,0.f,1.f);
     break;
    case Hall:
     // Ivory arch rims, pooled light in the throne centre and existing sconces.
     warm=.28f*glow({6.97,8.94,33.24},{1.90,1.56,2.05})+.16f*glow({6.05,7.26,34.53},{1.98,1.07,2.12});
     for(float a:{-1.f,1.f})for(float b:{-1.13f,.67f,2.62f}) warm+=.30f*glow({7.6f+a*2.74f,8.25f,33.67f+b},{.57f,.65f,.69f});
     warm+=.16f*glow({5.84f,8.66f,37.09f},{1.79f,1.23f,1.24f});
     cool=.16f;
     break;
    case Castle:
     warm=.12f*clamp((p.y-5.f)/4.4f,0.f,1.f);
     cool=.17f*clamp((7.6f-p.y)/4.4f,0.f,1.f);
     break;
    case Town: case Workshop:
     warm=.092f*clamp((p.y+.5f)/2.2f,0.f,1.f);
     cool=.14f*clamp((1.72f-p.y)/3.f,0.f,1.f);
     break;
    case Ground:ao*=.53f;break;
   }
   float occlusion=.39f*ao;
   V gain=V{1,1,1}-V{1.12f,.96f,.65f}*occlusion-V{1.f,.78f,.24f}*cool+V{1.f,.73f,.36f}*warm;
   V bounce=V{11,14,30}*occlusion+V{23,12,2}*warm+V{16,17,37}*cool;
   for(int k=0;k<3;k++)v.rgba[k]=clamp(lroundf(v.rgba[k]*gain.get(k)+bounce.get(k)),0L,255L);
  }
 }
 return fwrite(vert.data(),sizeof(Vertex),vert.size(),stdout)==vert.size()?0:4;
}
