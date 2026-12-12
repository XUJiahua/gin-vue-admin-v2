"""License retention must not make arbitrary Go replacements acceptable."""
import importlib.util
from pathlib import Path
import unittest
from unittest import mock

ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location('licenses',ROOT/'scripts/go-release-licenses.py')
licenses=importlib.util.module_from_spec(spec);spec.loader.exec_module(licenses)

class ReplacementBoundary(unittest.TestCase):
    def reviewed(self):
        return {'Path':'github.com/rancher/remotedialer','Version':'v0.6.2-0.20261014155149-1e594259f9fc','Dir':str(ROOT/'server/third_party/remotedialer'),'Replace':{'Path':'./third_party/remotedialer','Dir':str(ROOT/'server/third_party/remotedialer')}}
    def test_exact_local_patch_reuses_real_whole_tree_verification(self):
        root,proof=licenses.module_root(ROOT/'server',self.reviewed())
        self.assertEqual(root,ROOT/'server/third_party/remotedialer')
        self.assertEqual(proof['sourceReceiptSHA256'],'2587f7d5fcf1248ee7449fe441e87aa7a3593e4dd2d86d8a84867dcf91653464')
        self.assertEqual(len(proof['patchReceiptSHA256']),64)
    def test_foreign_replacements_and_other_versions_are_refused(self):
        for field,value in [('Path','example.invalid/arbitrary'),('Version','v1.0.0')]:
            item=self.reviewed();item[field]=value
            with self.assertRaisesRegex(RuntimeError,'unreviewed'):licenses.module_root(ROOT/'server',item)
        for field,value in [('Path','../unreviewed'),('Dir',str(ROOT/'server/internal')),('Version','v1.0.0'),('Replace',{'Path':'nested'})]:
            item=self.reviewed();item['Replace'][field]=value
            with self.assertRaisesRegex(RuntimeError,'unreviewed'):licenses.module_root(ROOT/'server',item)
    def test_changed_reviewed_tree_is_not_accepted_for_its_license(self):
        with mock.patch.object(licenses.subprocess,'check_output',side_effect=licenses.subprocess.CalledProcessError(1,['provenance'])):
            with self.assertRaises(licenses.subprocess.CalledProcessError):licenses.module_root(ROOT/'server',self.reviewed())
    def test_unreplaced_modules_keep_the_standard_inventory_path(self):
        path,proof=licenses.module_root(ROOT/'server',{'Path':'example.invalid/module','Dir':'/bounded/cache/module'})
        self.assertEqual(path,Path('/bounded/cache/module'));self.assertIsNone(proof)

if __name__=='__main__':unittest.main()
