from random import *
from math import *
seed(57)
out=open('public/skyline.svg','w')
def write(s): print(s,file=out)
write('''<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="220" viewBox="0 0 1000 220" shape-rendering="crispEdges">
<title>Sunset over a wireless city</title>
<defs>
<linearGradient id="sky" x2="0" y2="1">
<stop stop-color="#4468da"/><stop offset=".23" stop-color="#8986ed"/><stop offset=".41" stop-color="#e89ed7"/><stop offset=".6" stop-color="#ffb790"/><stop offset=".74" stop-color="#ffe394"/>
</linearGradient>
<radialGradient id="glow"><stop stop-color="#ffe386"/><stop offset=".45" stop-color="#ffb878" stop-opacity=".65"/><stop offset="1" stop-color="#ffab6c" stop-opacity="0"/></radialGradient>
</defs>
<g transform="scale(2)">
<path fill="url(#sky)" d="M0 0H500V110H0Z"/>
<circle cx="414" cy="53" r="73" fill="url(#glow)"/>''')
pixels=[[None]*500 for _ in range(110)]
def rect(c,x,y,w=1,h=1):
 for j in range(max(0,y),min(110,y+h)):
  for i in range(max(0,x),min(500,x+w)): pixels[j][i]=c
def flush():pass
def export():
 colors={}
 for y,row in enumerate(pixels):
  for x,c in enumerate(row):
   if not c:continue
   w=1
   while x+w<500 and row[x+w]==c:w+=1
   h=1
   while y+h<110 and pixels[y+h][x:x+w]==[c]*w:h+=1
   for i in range(y,y+h):pixels[i][x:x+w]=[None]*w
   colors.setdefault(c,[]).append(f'M{x} {y}h{w}v{h}h-{w}Z')
 for c,d in colors.items():
  segments=''.join(d)
  write(f'<path fill="#{c}" d="{segments}"/>')
def line(c,x,y,X,Y,w=1):
 n=max(abs(X-x),abs(Y-y),1)
 for j in range(n+1): rect(c,round(x+(X-x)*j/n),round(y+(Y-y)*j/n),w)
def disc(c,x,y,r):
 for j in range(-r,r+1):
  w=round(sqrt(r*r-j*j))
  rect(c,x-w,y+j,2*w+1)
disc('ffd776',414,53,15)
disc('ffed93',414,53,14)
disc('fffcca',414,53,13)
flush()
def cloud(x,y,n,palette):
 c,d,e=palette
 for a in range(n):
  xx=x+randint(-12,13); yy=y+randint(-1,1)
  rect(c,xx,yy,randint(8,22))
  if a%2==0: rect(e,xx-12,yy-3,randint(2,9))
 for a in range(n):
  xx=x+randint(-6,11); yy=y-randint(2,n)
  w=randint(5,13)
  rect(d,xx,yy,w,y-yy)
  rect(e,xx+1,yy,w-2)
  rect(d,xx-4,yy+2,w,y-yy-2)
 rect(e,x-9,y,randint(18,41))
 flush()
for p in [(41,28,4),(165,21,3),(284,25,4),(378,15,3),(462,24,7),(492,16,4)]:
 cloud(*p,('b0a5f9','e7defb','fff3ed'))
for p in [(-7,42,5),(196,53,4),(311,45,7),(366,39,3),(448,38,4),(490,46,5)]: cloud(*p,('f2afca','ffd1cc','fff2dd'))
for _ in range(35):
 x=randrange(0,510);y=randrange(50,65)
 if x<430 and x>380:continue
 rect(choice(['ffd2a8','ffe2b6','ffc19a']),x,y,randint(3,30))
flush()
def hill(pts,c,w=2,d=1,end=110):
 for (x,y),(X,Y) in zip(pts,pts[1:]):
  for j in range(x,X,w):
   yy=round(y+(Y-y)*(j-x)/(X-x))+randint(-d,d)
   rect(c,j,yy,w,end-yy)
 flush()
for x,y in [(387,35),(397,31),(391,29),(248,51),(242,49)]:
 rect('64558d',x-2,y,2);rect('64558d',x,y+1);rect('64558d',x+1,y,2)
flush()
hill([(0,59),(35,70),(64,65),(87,68),(121,59),(177,74),(205,57),(215,53),(235,67),(254,58),(301,71),(331,56),(350,62),(372,52),(396,65),(402,63),(413,67),(446,56),(458,48),(500,62)],'cc87b4')
hill([(0,70),(34,75),(83,60),(152,76),(228,66),(264,75),(339,64),(366,61),(384,66),(399,74),(440,64),(470,54),(500,68)],'a875b4')
hill([(0,75),(41,79),(62,69),(98,80),(158,72),(221,78),(269,68),(312,75),(346,66),(394,81),(455,66),(500,59)],'8065a8')
def distant(base,clr):
 x=-3
 while x<500:
  w=randint(2,8); y=base-randint(2,16)
  rect(clr,x,y,w,base-y)
  rect(clr,x+1,y-2,w-2,2)
  x+=w+randint(-1,2)
 flush()
distant(87,'8363a4')
distant(93,'65579e')
def building(x,y,w,pal,height=98,spire=0):
 dark,lit,edge,glass=pal
 side=max(2,w//3)
 if spire:
  rect(dark,x+w//2,y-spire,1,spire)
  rect(dark,x+2,y-3,w-4,3)
  rect(dark,x+3,y-5,w-6,2)
  rect(edge,x+w//2,y-spire)
 else:
  rect(dark,x+2,y-2,randint(1,w-3),2)
 rect(dark,x,y,w,height-y)
 flush()
 xx=x+w-side if x<414 else x
 rect(lit,xx,y,side,height-y)
 rect(edge,xx,y,side,1)
 pat=randint(1,3)
 ox=x+1 if x<414 else x+side+1
 for j in range(y+2,height-1,3):
  if pat==1:
   rect(glass,ox,j,w-side-2)
   if random()<.38: rect('ffbd87',ox,j,randint(1,w-side-2))
  elif pat==2:
   for i in range(ox,ox+w-side-1,3):
    if random()<.55: rect(choice([glass,glass,'ffa986','ffdc91']),i,j,1,2)
  else:
   if random()<.55: rect('ffb188',xx+1,j,side-1)
 if pat==3:
  for i in range(ox,ox+w-side-1,3): rect(glass,i,y+1,1,height-y-1)
 flush()
back=('50478c','995e99','ff9b89','8364a1')
mid=('332e66','6c4d89','ff9e80','525192')
front=('232553','463971','e2817e','444378')
for x,y,w,h in [(5,54,12,11),(42,48,13,13),(60,60,15,0),(122,64,13,0),(241,59,9,0),(261,56,12,0),(292,56,11,0),(314,71,8,0),(379,64,9,6),(442,58,14,0),(475,54,9,0),(488,43,12,12)]: building(x,y,w,back,94,h)
for x,y,w,h in [(30,55,12,0),(77,67,9,0),(145,68,8,0),(223,67,13,0),(275,47,14,15),(298,64,12,0),(390,71,6,0),(433,64,12,0),(459,43,13,14),(480,62,9,0)]: building(x,y,w,mid,95,h)
for a,b in [(0,252),(252,343),(364,390),(427,500)]:
 x=a
 while x<b:
  w=randint(6,15)
  building(x,randint(70,88),w,mid,94)
  x+=w+randint(-1,1)
rect('b57fa8',0,94,500,16)
for _ in range(92):
 x=randrange(378,452)
 rect(choice(['ffb68a','ffe39b']) if 404<x<422 else '8b70a0',x,randrange(94,110),randint(1,9))
flush()
for a,b in [(0,322),(440,500)]:
 x=a
 while x<b:
  w=randint(7,18)
  building(x,randint(80,95),w,front,110)
  x+=w-1
def small(x,y):
 c='332e63'
 rect(c,x,y,1,44)
 line(c,x,y+7,x-4,y+42)
 line(c,x,y+7,x+4,y+42)
 for j in range(y+3,y+18,6):
  rect(c,x-4,j,9)
  rect(c,x-4,j-2,1,4)
  rect(c,x+4,j-2,1,4)
 rect('ff8369',x,y)
 flush()
small(187,53);small(321,58);small(494,64);small(16,59)
# tower 
def tower(x):
 shade='402852'; red='c33243'; coral='ff6048'; pale='fff4ce'; metal='aaa8d1'
 disc('f59494',x,5,3)
 rect(shade,x,5,1,23)
 rect(pale,x+1,6,1,12)
 rect(red,x-1,4,3,3)
 rect('ffb06f',x-1,4,3,2)
 rect('fff999',x,4,1,1)
 flush()
 for i,(a,b) in enumerate(zip([18,28,39,51,65,80,98],[28,39,51,65,80,98,119])):
  w=i+2; W=w+1
  color,light=(red,coral) if i%2==0 else (metal,pale)
  line(shade,x-w-1,a,x-W-1,b,3)
  line(shade,x+w-1,a,x+W-1,b,3)
  line(shade,x-w-1,a,x+W-1,b,2)
  line(shade,x+w-1,a,x-W-1,b,2)
  rect(shade,x-w-1,a,2*w+3,2)
  flush()
  line(color,x-w,a,x+W,b)
  line(light,x+w,a,x-W,b)
  line(color,x-w,a,x-W,b)
  line(light,x+w,a,x+W,b)
  rect(color,x-w,a,2*w+1)
  rect(light,x+1,a,w)
  flush()
 for y,w in [(45,11),(32,9),(20,8)]:
  line(shade,x-w+1,y+2,x-5,y+7,2)
  line(shade,x+w-1,y+2,x+4,y+7,2)
  line(metal,x-w+1,y+2,x-5,y+6)
  line(pale,x+w-1,y+2,x+4,y+6)
  flush()
  rect(shade,x-w-1,y,w*2+3,3)
  rect(shade,x-w+1,y-3,w*2-1)
  for k in range(x-w+1,x+w,3):rect(shade,k,y-3,1,4)
  rect(metal,x-w,y,w*2+1)
  rect(pale,x+1,y,w)
  flush()
  for xx in [x-w,x+w,x-1]:
   rect(shade,xx-2,y-7,5,10)
   rect(metal,xx-1,y-6,3,8)
   rect(pale,xx,y-6,2 if xx>x else 1,7)
   rect('8283ac',xx-1,y,1,2)
   rect('ffffff',xx-1,y-7,3)
   flush()
 disc(shade,x+5,55,4)
 disc(metal,x+6,55,3)
 disc(pale,x+7,55,2)
 flush()
tower(355)
def tree(x,y,h,c):
 rect(c,x,y,1,h+2)
 for d in range(2,h):
  w=round(d*.27*(1-.21*((d+2)%4)))
  rect(c,x-w,y+d,2*w+1)
hill([(279,111),(309,102),(325,96),(349,91),(361,93),(379,98),(411,110)],'373064')
for _ in range(33):
 x=randint(309,394)
 y=round(93+abs(x-354)*.3)
 h=randint(6,22) if abs(x-355)>16 else randint(4,9)
 tree(x,y-h,h+4,'373064')
flush()
hill([(0,104),(101,108),(185,96),(228,110),(285,110),(334,99),(362,96),(418,110),(468,102),(500,87)],'1c1b42')
for _ in range(65):
 x=choice([randint(0,217),randint(297,388),randint(458,508)])
 y=round(100+abs(x-347)*.25) if 250<x<410 else round(103-(x-458)*.35) if x>450 else round(100+abs(x-177)*.05)
 h=randint(8,14) if x>480 or (303<x<345) else randint(5,13)
 tree(x,y-h,h+6,'1c1b42')
flush()
for x,y,h in [(9,73,33),(21,82,28),(162,76,31),(308,82,28),(319,75,34),(328,82,27),(339,71,32),(344,79,28),(373,76,28),(382,83,25),(470,84,25),(480,75,27),(496,60,35)]:
 tree(x,y,h,'1c1b42')
export()
write('</g></svg>')
