"""Original vector flower illustrations; no external assets or fonts."""
from pathlib import Path
import math
root=Path('public/flowers');root.mkdir(parents=True,exist_ok=True)

def stem():
 return '<path d="M65 174 Q78 120 65 62" fill="none" stroke="#67866c" stroke-width="3" stroke-linecap="round"/><path d="M69 139 Q32 119 40 100 Q67 104 69 139 M69 119 Q100 97 100 82 Q75 85 69 119" fill="#789781"/><path d="M70 135L43 107M70 115L97 88" stroke="#55765d" fill="none" stroke-width="1"/>'
def blossom(x,y,r,color,center='#d6a34e',petals=9):
 s=''
 for i in range(petals):
  a=360*i/petals
  s+=f'<ellipse cx="{x}" cy="{y-r*.57}" rx="{r*.38}" ry="{r*.66}" fill="{color}" stroke="#6a5b42" stroke-opacity=".1" stroke-width=".6" transform="rotate({a} {x} {y})"/>'
 s+=f'<circle cx="{x}" cy="{y}" r="{r*.32}" fill="{center}"/><circle cx="{x-2}" cy="{y-2}" r="{r*.17}" fill="#f0d07a" opacity=".65"/>'
 return s
for n in range(1,17):
 s=stem()
 if n==1:
  s='<path d="M65 175L65 92M65 145L37 65M65 130L93 48M65 115L55 41M65 110L78 28M40 77L23 45M88 60L111 39" stroke="#7c9881" stroke-width="2" fill="none"/>'
  for x,y in [(37,65),(23,45),(55,41),(78,28),(93,48),(111,39),(48,86),(72,68),(91,80),(26,75),(64,94)]:s+=blossom(x,y,6,'#fbfaf0','#d9bd79',5)
 elif n==2:
  s='<path d="M65 175Q82 101 66 22" fill="none" stroke="#779484" stroke-width="2.5"/>'
  for i in range(6):
   y=43+i*19;xx=67+math.sin(i)*3
   s+=f'<ellipse cx="{xx-12}" cy="{y}" rx="15" ry="10" fill="{["#91aaa0","#9ab1a5","#7f9e90"][i%3]}" transform="rotate({-20+i*2} {xx-12} {y})"/><ellipse cx="{xx+13}" cy="{y-9}" rx="14" ry="10" fill="#8ca99b" transform="rotate(-22 {xx+13} {y-9})"/>'
 elif n in [3,4,6]:
  s+=blossom(65,56,29 if n==6 else 25,'#e5b84f' if n==6 else '#fffdf4','#71513e' if n==6 else '#d4a03e',12 if n==6 else 10)
  if n==3:s+='<path d="M66 96Q46 66 34 78" stroke="#6d8b70" fill="none" stroke-width="2"/>'+blossom(34,74,13,'#fffdf4')
 elif n in [5,7,8,9]:
  colors={5:['#db8a9b','#edb0b8','#f4c5cb'],7:['#deded1','#f2f0e4','#fffdf5'],8:['#dba994','#edc4a7','#f4d3b7'],9:['#ac4658','#c15b6b','#da7c88']}[n]
  for j,(r,c) in enumerate(zip([30,23,15],colors)):
   for k in range(7):
    a=k*2*math.pi/7+j*.6;x=65+math.cos(a)*r*.45;y=56+math.sin(a)*r*.45
    s+=f'<ellipse cx="{x}" cy="{y}" rx="{r*.56}" ry="{r*.68}" fill="{c}" transform="rotate({k*51} {x} {y})"/>'
  s+='<path d="M59 58Q65 46 74 53Q75 61 65 63" stroke="#855558" stroke-opacity=".35" stroke-width="1.2" fill="none"/>'
 elif n in [10,11,13]:
  for j,(x,y,r) in enumerate([(48,48,17),(74,40,19),(87,61,17),(57,70,19),(67,56,18)]):
   s+=blossom(x,y,r if n!=11 else r*.6,['#b6b1d1','#bfc4da','#a1b7d0','#d3bed3'][j%4],'#d1b875',5 if n==10 else 4)
 elif n==12:
  s+='<path d="M65 76Q26 53 41 27Q64 18 65 58Q66 14 85 25Q107 43 72 74Q112 65 99 87Q77 103 65 76Q45 104 32 82Q30 68 65 76" fill="#8b90bb" stroke="#787ca4" stroke-width="1"/><path d="M64 77L53 52M66 76L78 50" stroke="#e7c96d" stroke-width="4" stroke-linecap="round"/>'
 elif n==14:
  s='<path d="M61 175Q51 101 70 34Q92 29 96 56" fill="none" stroke="#67896e" stroke-width="3"/><path d="M61 159Q16 79 39 74Q65 96 61 159M63 148Q109 96 106 70Q82 80 63 148" fill="#7c9b7c"/>'
  for x,y in [(91,48),(80,69),(72,90),(66,110)]:s+=f'<path d="M{x-8} {y}Q{x-9} {y+15} {x-12} {y+18}Q{x} {y+25} {x+11} {y+18}Q{x+6} {y+12} {x+6} {y}Z" fill="#f7f6e8" stroke="#d2d9c7" stroke-width="1"/>'
 elif n in [15,16]:
  c='#e6b45c' if n==15 else '#cf6d74';c2='#f3d083' if n==15 else '#e99a99'
  s+=f'<path d="M43 28Q61 38 64 22Q74 39 87 27L86 60Q80 82 64 81Q44 76 43 57Z" fill="{c}"/><path d="M44 29Q76 52 65 80Q49 72 46 58Z" fill="{c2}"/><path d="M86 28Q61 44 65 80" fill="none" stroke="#995b55" stroke-opacity=".3"/>'
 svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 190">'+s+'</svg>'
 (root/f'F{n:02}.svg').write_text(svg)
print('Created 16 original botanical illustrations.')

for n in range(17,31):
 s=stem()
 if n==17:
  for a in range(0,360,60):s+=f'<path d="M65 60Q42 45 65 12Q89 43 65 60" fill="#faf7e6" stroke="#d5d9c9" transform="rotate({a} 65 60)"/>'
  s+='<path d="M65 60L55 43M65 60L76 45M65 60L66 36" stroke="#b79858" stroke-width="2"/>'
 elif n==18:s+=blossom(65,53,31,'#df966b','#795946',17)
 elif n in [19,26]:
  for j in range(4):
   for a in range(0,360,45):s+=f'<ellipse cx="65" cy="{43+j*3}" rx="{20-j*4}" ry="{24-j*4}" fill="{["#c98598","#dea2ad","#edbcc2","#f4d0d1"][j]}" transform="rotate({a+j*15} 65 57)"/>'
 elif n in [20,22,23,24]:
  s+='<path d="M65 114L66 20M65 89L38 55M65 74L91 34" fill="none" stroke="#73917a" stroke-width="2"/>'
  for j,(x,y) in enumerate([(66,25),(57,44),(76,53),(63,70),(38,55),(90,34)]):
   c={20:'#9bb5d2',22:'#e2a8ba',23:'#ecd080',24:'#b5a7cc'}[n]
   if n==24:s+=f'<path d="M{x-7} {y}Q{x-8} {y+10} {x-12} {y+16}Q{x} {y+24} {x+11} {y+16}Q{x+7} {y+10} {x+7} {y}Z" fill="{c}" stroke="#8f83ae" stroke-width=".6"/>'
   else:s+=blossom(x,y,10 if n==20 else 12,c,'#d3b76a',5)
 elif n==21:
  for x,y in [(48,48),(77,44),(66,70)]:s+=blossom(x,y,20,'#a397bd','#e1c77f',5)
 elif n==25:s+='<path d="M65 85Q29 58 51 27Q70 11 88 23Q112 63 65 85" fill="#f3f3e9" stroke="#cbd5c7"/><path d="M65 84Q57 58 70 35Q70 65 65 84" fill="#d9b956"/><path d="M51 27Q66 53 89 23" fill="#e5e8da"/>'
 elif n==27:
  s+=blossom(65,53,29,'#d9906b','#f1c5a2',5)+'<path d="M58 56Q65 78 74 55Q65 48 58 56" fill="#b75d61"/>'
 elif n==28:
  s='<path d="M65 176L65 30" stroke="#839a90" stroke-width="2"/>'
  for i in range(5):
   y=44+i*25
   s+=f'<path d="M65 {y+24}Q31 {y+18} 32 {y}Q48 {y-7} 65 {y+24}Q81 {y-8} 100 {y}Q96 {y+22} 65 {y+24}" fill="#b7c4bb" stroke="#98aca0" stroke-width="1"/>'
 elif n==29:
  s='<path d="M65 175 65 55M65 110 32 43M65 100 95 42M65 85 47 30M65 80 80 23" stroke="#86a18b" stroke-width="1.5" fill="none"/>'
  for x,y in [(65,55),(32,43),(95,42),(47,30),(80,23)]:
   for j in range(6):s+=blossom(x+(j%3-1)*6,y+(j//3-1)*5,4,'#fffdf3','#d9c997',5)
 else:
  s='<path d="M65 176L65 30M65 120L35 73M65 101L91 54M65 78L46 39" stroke="#7e8d6d" stroke-width="2" fill="none"/>'
  for x,y in [(65,30),(62,55),(46,39),(91,54),(35,73),(75,78),(51,94)]:s+=f'<circle cx="{x}" cy="{y}" r="8" fill="#b66361"/><circle cx="{x-2}" cy="{y-2}" r="2" fill="#e4b0a1"/>'
 (root/f'F{n:02}.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 190">'+s+'</svg>')
print('Created 14 additional original botanical illustrations (30 total).')

# Additional original silhouettes for expanded cut-flower and foliage catalogue.
for n in range(31,61):
 s=stem()
 if n in [31,54]:
  for layer,(r,c) in enumerate([(32,'#d39baf' if n==31 else '#d98e65'),(24,'#e7b8c8' if n==31 else '#eab084'),(15,'#f2d1d9' if n==31 else '#f1c99d')]):s+=blossom(65,58,r,c,'#d5b56f',12)
 elif n in [32,45,49,52,55,57]:
  colors={32:'#b7a3cb',45:'#93abc9',49:'#a5a0c4',52:'#929fc1',55:'#b7a4c7',57:'#d7adbd'}
  s+='<path d="M65 132L65 20M65 98L42 45M65 90L89 34" fill="none" stroke="#7e9b7d" stroke-width="2"/>'
  for i in range(13):
   x=65+(i%3-1)*(5+i%4*2);y=26+i*5
   s+=blossom(x,y,6 if n!=45 else 9,colors[n],'#d4ba86',5)
 elif n==33:
  s+='<path d="M65 154Q42 31 89 24" fill="none" stroke="#7b947a" stroke-width="2"/>'
  for x,y in [(65,39),(83,65),(52,78)]:
   s+=blossom(x,y,21,'#f0d7df','#b77794',5)
   s+=f'<path d="M{x-6} {y}Q{x} {y+18} {x+7} {y}Q{x} {y-6} {x-6} {y}" fill="#c28ba5"/>'
 elif n in [34,40,41,44]:
  c={34:'#ede6f2',40:'#e9b4c8',41:'#8fa9ce',44:'#b8a7ce'}[n]
  s+=blossom(65,56,28,c,'#3f4c54' if n==34 else '#d6b35f',8 if n in [34,40] else 14)
 elif n in [35,42]:
  s+='<path d="M65 159 65 24" stroke="#7a9a7b" stroke-width="3"/>'
  for i in range(5):s+=blossom(65+(i%2*2-1)*10,30+i*19,14,'#e0b0c5' if n==35 else '#bfabcd','#e1c494',5)
 elif n in [36,43,46]:
  for a in range(0,360,60):s+=f'<path d="M65 59Q40 44 65 16Q91 43 65 59" fill="{["#d99091","#e4bfd0","#fff8e0"][[36,43,46].index(n)]}" stroke="#bfa496" stroke-width=".5" transform="rotate({a} 65 59)"/>'
  s+='<circle cx="65" cy="59" r="7" fill="#d4b360"/>'
 elif n==37:
  s+='<path d="M65 83Q23 63 34 35Q44 12 65 34Q91 10 98 37Q105 68 65 83" fill="#c68083"/><path d="M65 74 76 24" stroke="#d4bf70" stroke-width="6" stroke-linecap="round"/>'
 elif n==38:
  s+='<path d="M65 175 68 64" stroke="#7e9a7f" stroke-width="4"/><path d="M37 71 101 54 81 81Z" fill="#7e9e80"/><path d="M61 65 51 16 73 58 81 24 81 63 103 39 87 70" fill="#e3a06a"/><path d="M69 69 92 36 83 76" fill="#91a8c5"/>'
 elif n==39:s+=blossom(65,56,29,'#e6b561','#ab7e44',16)
 elif n in [47,48]:
  for radius,c in [(29,'#deb7c5' if n==47 else '#e7e9d8'),(21,'#edcbd4' if n==47 else '#f3f2e5'),(13,'#f4dde1' if n==47 else '#fffaf0')]:s+=blossom(65,55,radius,c,'#cfba76',7)
 elif n in [50,51,60]:
  s='<path d="M65 175L65 28M65 121L35 62M65 94L94 41" stroke="#7a977b" stroke-width="2" fill="none"/>'
  for j in range(9):
   y=35+j*12
   if n==60:s+=f'<path d="M65 {y} 38 {y-10}M65 {y} 94 {y-14}M50 {y-6} 42 {y-15}M80 {y-7} 88 {y-21}" stroke="#91a88a" stroke-width="1" fill="none"/>'
   else:
    rx,ry=(3,13) if n==50 else (9,12)
    s+=f'<ellipse cx="{56-j%2*4}" cy="{y}" rx="{rx}" ry="{ry}" fill="#95ac8d" transform="rotate(-42 {56-j%2*4} {y})"/><ellipse cx="75" cy="{y-5}" rx="{rx}" ry="{ry}" fill="#7f9e80" transform="rotate(45 75 {y-5})"/>'
 elif n==53:
  s='<path d="M65 175L65 24M65 101 35 52M65 93 96 42" stroke="#83996d" stroke-width="2" fill="none"/>'
  for i in range(25):s+=blossom(40+i%7*7,27+i//7*15+i%3*3,4,'#e8cc78','#c7a451',5)
 elif n==56:
  for a in range(0,360,30):s+=f'<path d="M65 74Q31 55 48 23Q69 33 65 74" fill="#ca9ba9" stroke="#ae8191" stroke-width=".7" transform="rotate({a} 65 58)"/>'
  s+='<ellipse cx="65" cy="57" rx="17" ry="25" fill="#ead5ca"/><path d="M52 37v35m8-41v46m9-46v46m8-41v35" stroke="#beaaa1" stroke-width="1"/>'
 elif n==58:
  s+='<path d="M65 113 35 58M65 108 91 45" stroke="#879d7b" fill="none" stroke-width="2"/>'
  for x,y in [(65,51),(35,58),(91,45)]:s+=blossom(x,y,15,'#ba96b6','#cbb16d',15)
 else:
  s+='<circle cx="65" cy="47" r="20" fill="#d6be6a"/><g fill="#c4a856">'
  for x,y in [(58,39),(69,37),(77,47),(66,48),(55,51),(64,59),(73,57)]:s+=f'<circle cx="{x}" cy="{y}" r="2"/>'
  s+='</g>'
 (root/f'F{n:02}.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 190">'+s+'</svg>')
print('Expanded catalogue artwork: 60 original SVGs.')
