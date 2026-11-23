"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Button, Card, Field, Icon, IconButton, ImageUpload, Input, KpiStrip, PageHeader, Tabs, Textarea } from "@/components/ui";
import { useToast } from "@/store/toast";
import { useCreateProduct } from "../hooks";
import { money } from "../model";
import { LegacyBand } from "@/components/patterns";

type VariantRow = { name: string; price: string; display: string; qty: string };

/** Thương mại · Tạo sản phẩm: parent first, then each variant; a failing variant does not roll back the parent. */
export function ProductNewView() {
  const router = useRouter();
  const toast = useToast();
  const create = useCreateProduct();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [price, setPrice] = useState("");
  const [display, setDisplay] = useState("");
  const [option, setOption] = useState("Size");
  const [image, setImage] = useState<string | null>(null);
  const [specs, setSpecs] = useState<[string, string][]>([["Chất liệu", ""]]);
  const [variants, setVariants] = useState<VariantRow[]>([{ name: "M", price: "", display: "", qty: "" }]);
  const [result, setResult] = useState<{
    parent: string;
    created: string[];
    failed: string[];
  } | null>(null);

  const setV = (i: number, k: keyof VariantRow, v: string) => setVariants(variants.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const submit = () => {
    if (!name.trim() || !price) return toast("Nhập tên dòng và giá mặc định.", "err");
    create.mutate(
      {
        name,
        description: desc,
        price: +price,
        display: +display,
        option,
        specs,
        variants,
      },
      { onSuccess: setResult },
    );
  };

  return (
    <>
      <button type="button" className="back" onClick={() => router.push("/admin/cmsProducts")}>
        <Icon name="back" />
        {" Sản phẩm"}
      </button>
      <PageHeader
        tag="SẢN PHẨM"
        eyebrow="Thương mại · Tạo sản phẩm"
        title="Sản phẩm mới"
        subtitle="Tạo sản phẩm cha trước, sau đó tạo từng biến thể — biến thể lỗi không làm mất sản phẩm cha."
        actions={
          <Button variant="primary" loading={create.isPending} onClick={submit}>
            Tạo sản phẩm
          </Button>
        }
      />
      <LegacyBand />
      {result && (
        <Alert tone="warn" icon={null}>
          <b>Sản phẩm cha “{result.parent}” đã tạo.</b>
          {result.created.map((t) => (
            <div key={t}>✓ Biến thể {t}</div>
          ))}
          {result.failed.map((t) => (
            <div key={t} className="c-red">
              ✕ {t}
            </div>
          ))}
        </Alert>
      )}
      <div className="split" style={{ gridTemplateColumns: "minmax(0,1fr) 280px" }}>
        <div className="stack">
          <Card>
            <div className="card-h">
              <span className="h3">Dòng sản phẩm</span>
            </div>
            <div className="card-b fgrid">
              <Field label="Tên" required full>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Mô tả" full>
                <Textarea style={{ height: 70, padding: 8 }} value={desc} onChange={(e) => setDesc(e.target.value)} />
              </Field>
              <Field label="Giá mặc định" required>
                <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} />
              </Field>
              <Field label="Giá hiển thị">
                <Input type="number" value={display} onChange={(e) => setDisplay(e.target.value)} />
              </Field>
              <Field label="Tên tuỳ chọn">
                <Input value={option} onChange={(e) => setOption(e.target.value)} placeholder="VD: Size" />
              </Field>
              <Field label="Ảnh" as="div">
                <ImageUpload value={image} onChange={setImage} />
              </Field>
            </div>
          </Card>
          <Card>
            <div className="card-h">
              <span className="h3">Thông số</span>
              <Button variant="ghost" size="sm" icon="plus" onClick={() => setSpecs([...specs, ["", ""]])}>
                Thêm dòng
              </Button>
            </div>
            <div className="card-b stack" style={{ gap: 6 }}>
              {specs.map((s, i) => (
                <div key={i} className="row" style={{ flexWrap: "nowrap" }}>
                  <Input value={s[0]} onChange={(e) => setSpecs(specs.map((x, j) => (j === i ? [e.target.value, x[1]] : x)))} placeholder="Tên" />
                  <Input value={s[1]} onChange={(e) => setSpecs(specs.map((x, j) => (j === i ? [x[0], e.target.value] : x)))} placeholder="Giá trị" />
                  <IconButton icon="xl" label="Bỏ dòng" onClick={() => setSpecs(specs.filter((_, j) => j !== i))} />
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <div className="card-h">
              <span className="h3">Biến thể</span>
              <Button variant="ghost" size="sm" icon="plus" onClick={() => setVariants([...variants, { name: "", price: "", display: "", qty: "" }])}>
                Thêm biến thể
              </Button>
            </div>
            <div className="card-b stack" style={{ gap: 6 }}>
              {variants.map((v, i) => (
                <div key={i} className="row" style={{ flexWrap: "nowrap" }}>
                  <span className="tag">{i + 1}</span>
                  <Input value={v.name} onChange={(e) => setV(i, "name", e.target.value)} placeholder="Tên" />
                  <Input value={v.price} onChange={(e) => setV(i, "price", e.target.value)} placeholder="Giá" />
                  <Input value={v.display} onChange={(e) => setV(i, "display", e.target.value)} placeholder="Giá hiển thị" />
                  <Input value={v.qty} onChange={(e) => setV(i, "qty", e.target.value)} placeholder="SL" />
                  {variants.length > 1 && <IconButton icon="xl" label="Bỏ biến thể" onClick={() => setVariants(variants.filter((_, j) => j !== i))} />}
                </div>
              ))}
            </div>
          </Card>
        </div>
        <Card style={{ alignSelf: "start" }}>
          <div className="thumb" style={{ width: "100%", height: 160 }} />
          <div className="card-b stack" style={{ gap: 4 }}>
            <b>{name || "Tên dòng sản phẩm"}</b>
            <span className="num" style={{ fontSize: 22, color: "var(--red)" }}>
              {price ? money(+price) : "—"}
            </span>
            <span className="cs">{variants.length} biến thể</span>
          </div>
        </Card>
      </div>
    </>
  );
}
