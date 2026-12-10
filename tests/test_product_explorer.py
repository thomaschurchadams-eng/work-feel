import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

MODULE = Path(__file__).resolve().parents[1] / 'scripts' / 'render-product-explorer.py'
spec = importlib.util.spec_from_file_location('explorer', MODULE)
explorer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(explorer)


class ExplorerTests(unittest.TestCase):
    def setUp(self):
        self.raw = json.dumps({'sourceRevision':'a'*40,'catalogue':{'records':[
            {'id':'case:1','heldFromPromotion':True},
            {'id':'case:2','heldFromPromotion':False}
        ]}}).encode()
        self.sample = {'product_id':'test','source_binding':{
            'catalogue_sha256':hashlib.sha256(self.raw).hexdigest(),'source_revision':'a'*40
        },'records':[{'catalogue_id':'case:1','title':'Scheduled demonstration',
            'article_url':'https://example.com/a','stage':'demonstration',
            'stage_qualifier':'scheduled; occurrence unverified',
            'verification_status':'metadata-only','hold':{'active':True,'reason':'identity unresolved'},
            'stage_basis':{'source_pointer':{'repository_path':'evidence.json','field':'limit'},
                'short_explanation':'A future demonstration was announced.'},
            'functions':[],'technologies':[],'source_urls_recorded':[],
            'limitations':['No production or outcome evidence.']} ]}

    def test_pinned_bytes_and_hold_are_required(self):
        self.assertEqual(len(explorer.validate(self.sample,self.raw)),1)
        with self.assertRaisesRegex(ValueError,'bytes'):
            explorer.validate(self.sample,self.raw+b' ')
        x=copy.deepcopy(self.sample);x['records'][0]['hold']['active']=False
        with self.assertRaisesRegex(ValueError,'hold'):
            explorer.validate(x,self.raw)

    def test_identity_and_stage_are_not_invented(self):
        for key,value in [('catalogue_id','missing'),('stage','verified-benefit')]:
            x=copy.deepcopy(self.sample);x['records'][0][key]=value
            with self.assertRaises(ValueError):explorer.validate(x,self.raw)
        x=copy.deepcopy(self.sample);x['records'].append(x['records'][0])
        with self.assertRaisesRegex(ValueError,'repeated'):explorer.validate(x,self.raw)

    def test_screening_cannot_self_certify_reviewed_sources(self):
        self.sample['records'][0]['verification_status']='original-source-reviewed'
        self.sample['records'][0]['source_review']={'reviewer':'fake','observed_at':'today','receipt':'fake','evidence_sha256':'a'}
        with self.assertRaisesRegex(ValueError,'metadata-only'):
            explorer.validate(self.sample,self.raw)

    def test_manifest_pins_all_sample_content(self):
        raw=json.dumps(self.sample).encode()
        manifest={'sample':{'sha256':hashlib.sha256(raw).hexdigest(),'records':1},
                  'source_binding':self.sample['source_binding'],
                  'records':[{'catalogue_id':'case:1'}]}
        mraw=json.dumps(manifest).encode();pin=hashlib.sha256(mraw).hexdigest()
        self.assertEqual(explorer.admit_sample(raw,mraw,pin),self.sample)
        x=copy.deepcopy(self.sample);x['records'][0]['limitations']=[]
        with self.assertRaisesRegex(ValueError,'Sample bytes'):
            explorer.admit_sample(json.dumps(x).encode(),mraw,pin)
        with self.assertRaisesRegex(ValueError,'Manifest'):
            explorer.admit_sample(raw,mraw+b' ',pin)

    def test_untrusted_text_and_links_cannot_inject_markup(self):
        x=copy.deepcopy(self.sample)
        x['records'][0]['title']='</script><script>alert(1)</script>'
        x['records'][0]['article_url']='javascript:alert(1)'
        x['records'][0]['source_urls_recorded']=['https://name:secret@example.com','javascript:alert(1)']
        out=explorer.render(x,self.raw)
        self.assertNotIn('</script><script>alert',out)
        self.assertNotIn('href="javascript:',out)
        self.assertNotIn('href="https://name:secret',out)
        self.assertIn('&lt;script&gt;',out)

    def test_stage_qualifier_and_unknowns_remain_visible(self):
        out=explorer.render(self.sample,self.raw)
        self.assertIn('scheduled; occurrence unverified',out)
        self.assertIn('Attribution hold',out)
        self.assertIn('Original source review pending',out)
        self.assertIn('Source revision: '+'a'*40,out)
        self.assertIn('Recorded source date: Unknown',out)
        self.assertIn('Evidence path: evidence.json',out)

    def test_search_includes_names_only_in_evidence(self):
        self.sample['records'][0]['stage_basis']['supporting_text_recorded']='Arizona Financial was the named institution.'
        out=explorer.render(self.sample,self.raw)
        from html.parser import HTMLParser
        class Reader(HTMLParser):
            searches=[]
            def handle_starttag(self,tag,attrs):
                if tag=='article':self.searches.append(dict(attrs)['data-search'])
        p=Reader();p.feed(out)
        self.assertIn('arizona financial',p.searches[0])

    def test_output_preserves_sources_and_unknown_existing_work(self):
        with tempfile.TemporaryDirectory() as d:
            inp=Path(d)/'input.json';inp.write_text('input')
            out=Path(d)/'output.html'
            with self.assertRaisesRegex(ValueError,'aliases'):
                explorer.write_private(inp,'changed',[inp])
            a=explorer.write_private(out,'first',[inp])
            self.assertEqual(explorer.write_private(out,'first',[inp])['status'],'unchanged')
            with self.assertRaisesRegex(ValueError,'expected'):
                explorer.write_private(out,'second',[inp])
            self.assertEqual(out.read_text(),'first')
            explorer.write_private(out,'second',[inp],a['sha256'])
            self.assertEqual(out.read_text(),'second')
            alias=Path(d)/'alias';alias.symlink_to(inp)
            with self.assertRaisesRegex(ValueError,'symbolic'):
                explorer.write_private(alias,'changed',[inp])


if __name__=='__main__':unittest.main()
