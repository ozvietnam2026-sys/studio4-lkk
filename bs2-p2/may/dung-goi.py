import json,subprocess,os,sys
REPO="/tmp/bss-wt"; OUT=os.path.expanduser("~/bo-sung-so-2")
ds=json.load(open("os.path.expanduser("~/bo-sung-so-2/may/nhom-thieu-t6.json")")); chon=sys.argv[1].split(",")
idx={o["n"]:o for o in ds}
os.makedirs(OUT+"/dau-vao",exist_ok=True)
for n in chon:
    o=idx[n]
    subprocess.run(["node","scripts/goi-soan-so-tay.mjs",f"--nhom={n}","--out=tmp-bss"],cwd=REPO,check=True,capture_output=True)
    g=json.load(open(f"{REPO}/tmp-bss/{n}.json"))
    p=f"{REPO}/data/so-tay/{n}.json"; st=json.load(open(p)) if os.path.exists(p) else {}
    g["daCo"]={k:st.get(k,[]) for k in ("loaiTru","phanBiet","tieuChi6")}
    g["loHong"]={"loHong":f"Nhóm {n} có {o[chr(107)]} phân nhóm 6 số nhưng sổ tay chưa có tiêu chí 6 số nào: LLM sẽ dừng ở 4 số. Rà nguồn trong gói, tìm câu luật tách từng phân nhóm 6 số (tieuChi6); bổ sung loaiTru/phanBiet nếu sổ đang thiếu."}
    g.pop("huongDan",None)
    json.dump(g,open(f"{OUT}/dau-vao/{n}.json","w"),ensure_ascii=False,indent=1)
    print(n, os.path.getsize(f"{OUT}/dau-vao/{n}.json"))
