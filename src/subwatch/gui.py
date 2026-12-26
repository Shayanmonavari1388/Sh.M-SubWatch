"""Sh.M-SubWatch desktop GUI — dark, Persian-first, stdlib tkinter only."""
from __future__ import annotations
import tkinter as tk
from tkinter import ttk, messagebox
from .core import Subscription, totals_by_currency, upcoming_renewals, advance_renewal
from .db import Store

BG="#050b18"; SURF="#0b1526"; SURF2="#101e36"; BLUE="#1e9bff"; CYAN="#22d3ee"
TEXT="#eaf2ff"; MUTED="#93a7c4"; AMBER="#f5b544"; RED="#ff6b6b"; GREEN="#2fbf9b"
CUR={"IRT":"تومان","IRR":"ریال","USD":"دلار"}
PER={"weekly":"هفتگی","monthly":"ماهانه","yearly":"سالانه"}
RCUR={v:k for k,v in CUR.items()}; RPER={v:k for k,v in PER.items()}

def fmt(n):
    return f"{n:,.0f}" if abs(n-round(n))<.005 else f"{n:,.2f}"

class App(tk.Tk):
    def __init__(self, db=None):
        super().__init__()
        self.title("Sh.M-SubWatch — مدیریت اشتراک‌ها")
        self.geometry("1080x680"); self.minsize(900,560); self.configure(bg=BG)
        self.store=Store(db) if db else Store()
        self.edit_id=None
        self._style(); self._build(); self.refresh()
    def _style(self):
        s=ttk.Style(self); s.theme_use("clam")
        s.configure(".",background=BG,foreground=TEXT,font=("Segoe UI",11))
        s.configure("TFrame",background=BG); s.configure("Card.TFrame",background=SURF)
        s.configure("TLabel",background=BG,foreground=TEXT)
        s.configure("Card.TLabel",background=SURF,foreground=TEXT)
        s.configure("Muted.TLabel",background=BG,foreground=MUTED,font=("Segoe UI",10))
        s.configure("Title.TLabel",background=BG,foreground=TEXT,font=("Segoe UI",20,"bold"))
        s.configure("H.TLabel",background=SURF,foreground=CYAN,font=("Segoe UI",12,"bold"))
        s.configure("TEntry",fieldbackground=SURF2,foreground=TEXT,insertcolor=TEXT,bordercolor="#1d3357")
        s.configure("TCombobox",fieldbackground=SURF2,foreground=TEXT,arrowcolor=CYAN)
        s.map("TCombobox",fieldbackground=[("readonly",SURF2)],foreground=[("readonly",TEXT)])
        s.configure("TButton",background=SURF2,foreground=TEXT,borderwidth=0,padding=(14,8))
        s.map("TButton",background=[("active","#18335c")])
        s.configure("Primary.TButton",background=BLUE,foreground="#ffffff",font=("Segoe UI",11,"bold"))
        s.map("Primary.TButton",background=[("active","#0f7fd6")])
        s.configure("Danger.TButton",background="#3a1620",foreground=RED)
        s.configure("Treeview",background=SURF,fieldbackground=SURF,foreground=TEXT,rowheight=34,borderwidth=0)
        s.configure("Treeview.Heading",background=SURF2,foreground=CYAN,font=("Segoe UI",11,"bold"),borderwidth=0)
        s.map("Treeview",background=[("selected","#173a6b")],foreground=[("selected","#ffffff")])
        s.configure("TCheckbutton",background=SURF,foreground=TEXT)
        s.map("TCheckbutton",background=[("active",SURF)])
    def _build(self):
        head=ttk.Frame(self,padding=(20,16,20,8)); head.pack(fill="x")
        ttk.Label(head,text="Sh.M-SubWatch",style="Title.TLabel").pack(side="right")
        ttk.Label(head,text="مدیریت اشتراک‌ها و هزینه‌های نرم‌افزاری",style="Muted.TLabel").pack(side="right",padx=14)
        self.warn=ttk.Label(self,text="",foreground=AMBER,background=BG,font=("Segoe UI",11,"bold"))
        self.warn.pack(fill="x",padx=20)
        self.totals=ttk.Label(self,text="",style="Muted.TLabel"); self.totals.pack(fill="x",padx=20,pady=(2,8))
        body=ttk.Frame(self,padding=(20,0,20,16)); body.pack(fill="both",expand=True)
        # form (right side visually for RTL feel)
        form=ttk.Frame(body,style="Card.TFrame",padding=16,width=300); form.pack(side="right",fill="y",padx=(14,0)); form.pack_propagate(False)
        ttk.Label(form,text="اشتراک",style="H.TLabel").pack(anchor="e",pady=(0,10))
        self.vars={}
        fields=[("name","نام اشتراک"),("amount","مبلغ"),("renewal","تاریخ تمدید (YYYY-MM-DD)"),("category","دسته‌بندی"),("note","یادداشت")]
        for key,label in fields:
            ttk.Label(form,text=label,style="Card.TLabel").pack(anchor="e",pady=(8,2))
            v=tk.StringVar(); self.vars[key]=v
            e=ttk.Entry(form,textvariable=v,justify="right"); e.pack(fill="x")
        ttk.Label(form,text="ارز",style="Card.TLabel").pack(anchor="e",pady=(8,2))
        self.cur=tk.StringVar(value="تومان")
        ttk.Combobox(form,textvariable=self.cur,values=list(CUR.values()),state="readonly",justify="right").pack(fill="x")
        ttk.Label(form,text="دوره",style="Card.TLabel").pack(anchor="e",pady=(8,2))
        self.per=tk.StringVar(value="ماهانه")
        ttk.Combobox(form,textvariable=self.per,values=list(PER.values()),state="readonly",justify="right").pack(fill="x")
        self.active=tk.BooleanVar(value=True)
        ttk.Checkbutton(form,text="فعال است",variable=self.active).pack(anchor="e",pady=10)
        ttk.Button(form,text="ذخیره اشتراک",style="Primary.TButton",command=self.save).pack(fill="x",pady=(6,6))
        ttk.Button(form,text="فرم جدید",command=self.clear).pack(fill="x")
        # list
        left=ttk.Frame(body); left.pack(side="left",fill="both",expand=True)
        bar=ttk.Frame(left); bar.pack(fill="x",pady=(0,8))
        ttk.Button(bar,text="حذف",style="Danger.TButton",command=self.delete).pack(side="left")
        ttk.Button(bar,text="تمدید شد",command=self.renew).pack(side="left",padx=8)
        ttk.Button(bar,text="ویرایش",command=self.load_selected).pack(side="left")
        self.search=tk.StringVar(); self.search.trace_add("write",lambda *a:self.refresh())
        ttk.Entry(bar,textvariable=self.search,justify="right",width=28).pack(side="right")
        ttk.Label(bar,text="جست‌وجو",style="Muted.TLabel").pack(side="right",padx=8)
        cols=("state","renewal","period","amount","name")
        self.tree=ttk.Treeview(left,columns=cols,show="headings",selectmode="browse")
        for c,t,w in [("name","نام",220),("amount","مبلغ",150),("period","دوره",90),("renewal","تمدید",120),("state","وضعیت",90)]:
            self.tree.heading(c,text=t); self.tree.column(c,width=w,anchor="e")
        self.tree.pack(fill="both",expand=True)
        self.tree.bind("<Double-1>",lambda e:self.load_selected())
        self.tree.tag_configure("warn",foreground=AMBER); self.tree.tag_configure("off",foreground=MUTED)
    def refresh(self):
        subs=self.store.list(self.search.get().strip() if hasattr(self,"search") else "")
        for i in self.tree.get_children(): self.tree.delete(i)
        soon={s.id:d for s,d in upcoming_renewals(self.store.list(),7)}
        for s in subs:
            tag="off" if not s.active else ("warn" if s.id in soon else "")
            self.tree.insert("", "end", iid=str(s.id), tags=(tag,), values=(
                "فعال" if s.active else "غیرفعال", s.next_renewal or "—", PER[s.period],
                f"{fmt(s.amount)} {CUR[s.currency]}", s.name))
        tot=totals_by_currency(self.store.list())
        self.totals.config(text="  •  ".join(
            f"{CUR[c]}: ماهانه {fmt(v['monthly'])} / سالانه {fmt(v['yearly'])} ({int(v['count'])} اشتراک)"
            for c,v in tot.items()) or "هنوز اشتراک فعالی ثبت نشده است.")
        up=upcoming_renewals(self.store.list(),7)
        self.warn.config(text=("⚠ تمدید نزدیک: "+", ".join(
            f"{s.name} ({'گذشته' if d<0 else 'امروز' if d==0 else f'{d} روز دیگر'})" for s,d in up)) if up else "")
    def clear(self):
        self.edit_id=None
        for v in self.vars.values(): v.set("")
        self.cur.set("تومان"); self.per.set("ماهانه"); self.active.set(True)
    def selected(self):
        sel=self.tree.selection()
        return self.store.get(int(sel[0])) if sel else None
    def load_selected(self):
        s=self.selected()
        if not s: return
        self.edit_id=s.id
        self.vars["name"].set(s.name); self.vars["amount"].set(fmt(s.amount).replace(",",""))
        self.vars["renewal"].set(s.next_renewal); self.vars["category"].set(s.category); self.vars["note"].set(s.note)
        self.cur.set(CUR[s.currency]); self.per.set(PER[s.period]); self.active.set(s.active)
    def save(self):
        try:
            amount=float(self.vars["amount"].get().replace(",","").replace("٬","").strip() or 0)
            s=Subscription(name=self.vars["name"].get().strip(),amount=amount,
                currency=RCUR[self.cur.get()],period=RPER[self.per.get()],
                next_renewal=self.vars["renewal"].get().strip(),
                category=self.vars["category"].get().strip() or "other",
                note=self.vars["note"].get().strip(),active=self.active.get(),id=self.edit_id)
            self.store.update(s) if self.edit_id else self.store.add(s)
        except Exception as e:
            messagebox.showerror("Sh.M-SubWatch",f"ورودی درست نیست:\n{e}"); return
        self.clear(); self.refresh()
    def delete(self):
        s=self.selected()
        if s and messagebox.askyesno("حذف اشتراک",f"«{s.name}» حذف شود؟"):
            self.store.delete(s.id); self.clear(); self.refresh()
    def renew(self):
        s=self.selected()
        if not s or not s.next_renewal:
            messagebox.showinfo("Sh.M-SubWatch","اول یک اشتراک با تاریخ تمدید انتخاب کن."); return
        s.next_renewal=advance_renewal(s.next_renewal,s.period); self.store.update(s); self.refresh()

def main(db=None):
    App(db).mainloop(); return 0
if __name__=="__main__":
    raise SystemExit(main())
