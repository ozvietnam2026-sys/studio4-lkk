# Áp phản biện + chốt: SUA (chốt đồng ý) -> {...sua, phanBien, chotNguoiDoc}; BO (chốt đồng ý) -> xoá; bác/GIU -> giữ mục gốc.
import json,sys
for n in sys.argv[1:]:
    src=f"chot/{n}.json"
    try: d=json.load(open(src))
    except FileNotFoundError: d=json.load(open(f"phan-bien/{n}.json"))
    out=dict(d); dem={"giu":0,"sua":0,"xoa":0,"bac":0}
    for k in ("loaiTru","phanBiet","tieuChi6"):
        moi=[]
        for x in d.get(k,[]):
            pb=x.get("phanBien") or {}; kl=pb.get("ketLuan","GIU"); ch=x.get("chotNguoiDoc")
            if kl in("SUA","BO") and not ch: raise SystemExit(f"{n} {k}: {kl} chua chot")
            dy=bool(ch and ch.get("dongYPhanBien"))
            if kl=="SUA" and dy: moi.append({**pb["sua"],"phanBien":pb,"chotNguoiDoc":ch}); dem["sua"]+=1
            elif kl=="BO" and dy: dem["xoa"]+=1
            else:
                if kl!="GIU": dem["bac"]+=1
                else: dem["giu"]+=1
                moi.append(x)
        out[k]=moi
    out.pop("thieuPhanBien",None) if not out.get("thieuPhanBien") else None
    json.dump(out,open(f"ket-qua/{n}.json","w"),ensure_ascii=False,indent=1)
    print(n,dem)
