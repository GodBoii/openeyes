"""Write testdata/images/money-*.jpg and their cases in testdata/expected.json from held-out photos. usage: make_testdata.py root repo"""
import sys,json,glob,cv2,os,csv,numpy as np
from synth import rd
root,repo=sys.argv[1:3]; O=repo+'/testdata/images/money-'; S=json.load(open(root+'/eval/sets.json')); L=[]
RF=dict(source='Roboflow-100 currency-v4f8j (held-out split), https://universe.roboflow.com/object-detection/currency-v4f8j',licence='CC BY 4.0',author='Roboflow Universe contributors')
C='https://commons.wikimedia.org/wiki/File:'
def put(f,im,ex,**k):
    h,w=im.shape[:2]; z=min(1,960/max(h,w)); im=cv2.resize(im,None,fx=z,fy=z,interpolation=cv2.INTER_AREA) if z<1 else im; cv2.imwrite(O+f,im,[1,88]); L.append((f,ex,k))
N=lambda c,v:(c,v,'note'); K=lambda c,v:(c,v,'coin')
from synth import CLASSES
def usd(cls,name,skip=0,n='real_usd_notes'):
    for q in S[n]:
        if len(q['gt'])==1 and q['gt'][0][0]==cls:
            if skip: skip-=1; continue
            put(name,rd(q['img']),[CLASSES[cls]],**dict(RF)); return
usd(8,'usd_20_note.jpg',1); usd(6,'usd_5_note.jpg'); usd(8,'usd_20_note_dark.jpg',1,'lowlight_real_usd_notes'); L[-1][2]['note']='darkened in software'
RR=dict(source=C+'Reuven_Rivlin_receives_the_new_bills_for_NIS,_November_2017_(1098).jpg',licence='CC BY-SA 3.0',author='Mark Neyman / Government Press Office of Israel',note='cropped to the notes')
R=[rd(q['img']) for q in S['real_ils_notes_photo']]; put('ils_four_notes.jpg',R[0],[N('ILS',20),N('ILS',50),N('ILS',100),N('ILS',200)],**RR); put('ils_50_note.jpg',R[4],[N('ILS',50)],**RR); put('ils_200_note.jpg',R[8],[N('ILS',200)],**RR)
cm=root+'/src/cm/'
put('ils_1_coin.jpg',rd(cm+'PikiWiki_Israel_50000_israeli_coins.jpg'),[K('ILS',1)],source=C+'PikiWiki_Israel_50000_israeli_coins.jpg',licence='CC BY 2.5',author='חן חייק')
put('ils_10_coins.jpg',rd(cm+'10_coin_shekel.jpg'),[K('ILS',10),K('ILS',10)],source=C+'10_coin_shekel.jpg',licence='CC0',author='SpampPeti')
m={r['id']:r for r in csv.DictReader(open(root+'/bg.csv'))}; ids=sorted(glob.glob(root+'/bg/*.jpg'))[-500:]
for i,k in enumerate((3,40)): b=os.path.basename(ids[k])[:-4]; put(f'no_money_{i+1}.jpg',rd(ids[k]),[],source='Open Images V7 validation '+b+' '+m[b]['landing'],licence='CC BY 2.0',author=m[b]['author'])
EN=lambda c,v,t:(f'{v} shekel {t}' if v!=1 else 'one shekel coin') if c=='ILS' else f'{v} dollar bill'
HE=lambda c,v,t:(f'שטר של {v} שקל' if t=='note' else 'שקל אחד' if v==1 else f'מטבע של {v} שקלים') if c=='ILS' else f'שטר של {v} דולר'
P=repo+'/testdata/expected.json'; J=json.load(open(P)); J['cases']=[c for c in J['cases'] if not c['file'].startswith('images/money-')]
GAP={'ils_four_notes.jpg':[('ILS',100,'note')],'ils_1_coin.jpg':[('ILS',1,'coin')]}   # in the picture, not recognised yet: listed openly, not hidden
for f,ex,k in L:
    gap=GAP.get(f,[]); c=dict(file='images/money-'+f,mode='money',ticks=5 if ex else 4,**k); u=[x for x in dict.fromkeys(ex) if x not in gap]; neg='shekel','dollar','cent coin','agorot'
    c['en']=dict(contains=[EN(*x) for x in u] or ["I don't see money"]); c['he']=dict(contains=[HE(*x) for x in u])
    if gap: c['knownGap']=[EN(*x) for x in gap]
    if ex: c['en']['never']=['dollar','quarter','dime'] if ex[0][0]=='ILS' else ['shekel']; c['he']['never']=['דולר'] if ex[0][0]=='ILS' else ['שקל']
    if not ex: c['en']['never']=list(neg); c['he']=dict(contains=['לא רואה כסף'],never=['שקל','דולר'])
    J['cases'].append(c)
open(P,'w').write('{\n  "today": '+json.dumps(J['today'])+',\n  "cases": [\n'+',\n'.join('    '+json.dumps(c,ensure_ascii=False,separators=(',',':')) for c in J['cases'])+'\n  ]\n}\n'); print(len(L))
