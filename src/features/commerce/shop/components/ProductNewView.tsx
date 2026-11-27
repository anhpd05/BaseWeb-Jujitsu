"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Button, Card, Field, IconButton, Input, PageHeader, Textarea } from "@/components/ui";
import { useCreateProduct } from "../hooks";
import { money } from "../model";

type VariantRow = { name: string; price: string; display: string; qty: string };
type VariantErr = Partial<Record<keyof VariantRow, string>>;

const blank = (s: string) => s.trim() === "";
/** "" is fine for optional money fields; otherwise a number ≥ 0. */
const moneyErr = (s: string) => (blank(s) || (Number.isFinite(Number(s)) && Number(s) >= 0) ? undefined : "Nhập số tiền từ 0 trở lên.");

/** Cửa hàng · Tạo sản phẩm: parent first, then each variant; a failing variant does not roll back the parent. */
export function ProductNewView() {
  const router = useRouter();
  const create = useCreateProduct();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [price, setPrice] = useState("");
  const [display, setDisplay] = useState("");
  const [option, setOption] = useState("Size");
  const [specs, setSpecs] = useState<[string, string][]>([["Chất liệu", ""]]);
  const [variants, setVariants] = useState<VariantRow[]>([{ name: "M", price: "", display: "", qty: "" }]);
  const [tried, setTried] = useState(false);
  const [result, setResult] = useState<{ parent: string; created: string[]; failed: string[] } | null>(null);

  const setV = (i: number, k: keyof VariantRow, v: string) => setVariants(variants.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  // Checked before anything is sent, so a bad variant never leaves a half-created product behind.
  const nameErr = blank(name) ? "Nhập tên sản phẩm." : undefined;
  const priceErr = blank(price) ? "Nhập giá mặc định." : !Number.isFinite(Number(price)) || Number(price) <= 0 ? "Giá mặc định phải lớn hơn 0." : undefined;
  const displayErr = moneyErr(display);
  const specErrs = specs.map(([k, v]) => (blank(k) && !blank(v) ? "Nhập tên thông số." : undefined));
  const names = variants.map((v) => v.name.trim().toLowerCase());
  const variantErrs: VariantErr[] = variants.map((v, i) => ({
    name: blank(v.name) ? "Nhập tên biến thể." : names.indexOf(names[i]) !== i ? "Tên biến thể bị trùng." : undefined,
    price: moneyErr(v.price),
    display: moneyErr(v.display),
    qty: blank(v.qty) ? "Nhập số lượng." : !/^\d+$/.test(v.qty.trim()) ? "Số lượng là số nguyên từ 0." : undefined,
  }));
  const count = [nameErr, priceErr, displayErr, ...specErrs, ...variantErrs.flatMap((e) => Object.values(e))].filter(Boolean).length;
  const show = (e?: string) => (tried ? e : undefined);

  const submit = () => {
    if (count) return setTried(true);
    create.mutate(
      {
        name: name.trim(),
        description: desc,
        price: +price,
        display: blank(display) ? 0 : +display,
        option: option.trim(),
        specs: specs.filter(([k]) => !blank(k)),
        variants: variants.map((v) => ({ ...v, name: v.name.trim() })),
      },
      { onSuccess: (r) => (r.failed.length ? setResult(r) : router.push("/admin/cmsProducts")) },
    );
  };

  const totalQty = variants.reduce((n, v) => n + (/^\d+$/.test(v.qty.trim()) ? +v.qty : 0), 0);

  return (
    <>
      <PageHeader
        back={{ label: "Sản phẩm", onClick: () => router.push("/admin/cmsProducts") }}
        eyebrow="Cửa hàng · Sản phẩm"
        title="Tạo sản phẩm"
        subtitle="Nhập thông tin sản phẩm rồi thêm từng biến thể (size, màu…). Biến thể nào chưa tạo được thì sản phẩm vẫn được giữ lại."
        actions={
          <Button variant="primary" size="lg" loading={create.isPending} disabled={!!result} onClick={submit}>
            Tạo sản phẩm
          </Button>
        }
      />
      {result && (
        <Alert
          tone="warn"
          action={
            <Button size="sm" onClick={() => router.push("/admin/cmsProducts")}>
              Về danh sách
            </Button>
          }
        >
          <div className="ad-result">
            <b>Đã tạo sản phẩm “{result.parent}” nhưng còn {result.failed.length} biến thể chưa tạo được.</b>
            {result.created.map((t) => (
              <span key={t}>Đã tạo biến thể {t}</span>
            ))}
            {result.failed.map((t) => (
              <span key={t} className="c-red">
                Chưa tạo: {t}
              </span>
            ))}
            <span>Mở sản phẩm trong danh sách để thêm lại biến thể còn thiếu.</span>
          </div>
        </Alert>
      )}
      {tried && count > 0 && <Alert tone="err">Còn {count} ô chưa hợp lệ — xem các ô báo đỏ bên dưới.</Alert>}
      <div className="ad-new">
        <div className="stack">
          <Card>
            <div className="card-h">
              <span className="h3">Thông tin sản phẩm</span>
            </div>
            <div className="card-b fgrid">
              <Field label="Tên sản phẩm" required full error={show(nameErr)}>
                <Input value={name} invalid={!!show(nameErr)} aria-invalid={!!show(nameErr)} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Mô tả" full>
                <Textarea className="ad-textarea" value={desc} onChange={(e) => setDesc(e.target.value)} />
              </Field>
              <Field label="Giá mặc định" hint="đồng" required error={show(priceErr)}>
                <Input type="number" min={0} inputMode="numeric" value={price} invalid={!!show(priceErr)} aria-invalid={!!show(priceErr)} onChange={(e) => setPrice(e.target.value)} />
              </Field>
              <Field label="Giá hiển thị" hint="đồng, để trống nếu bằng giá mặc định" error={show(displayErr)}>
                <Input type="number" min={0} inputMode="numeric" value={display} invalid={!!show(displayErr)} aria-invalid={!!show(displayErr)} onChange={(e) => setDisplay(e.target.value)} />
              </Field>
              <Field label="Tên tuỳ chọn" full>
                <Input value={option} onChange={(e) => setOption(e.target.value)} placeholder="Ví dụ: Size" />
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
            <div className="card-b ad-rows">
              {specs.length === 0 && <span className="cs">Chưa có thông số. Bấm “Thêm dòng” nếu cần.</span>}
              {specs.map((s, i) => (
                <div key={i} className="ad-spec">
                  <Field label="Tên thông số" error={show(specErrs[i])}>
                    <Input value={s[0]} invalid={!!show(specErrs[i])} aria-invalid={!!show(specErrs[i])} onChange={(e) => setSpecs(specs.map((x, j) => (j === i ? [e.target.value, x[1]] : x)))} placeholder="Ví dụ: Chất liệu" />
                  </Field>
                  <Field label="Giá trị">
                    <Input value={s[1]} onChange={(e) => setSpecs(specs.map((x, j) => (j === i ? [x[0], e.target.value] : x)))} placeholder="Ví dụ: Cotton dày" />
                  </Field>
                  <IconButton icon="xl" label={`Bỏ thông số ${i + 1}`} onClick={() => setSpecs(specs.filter((_, j) => j !== i))} />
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
            <div className="card-b ad-rows">
              {variants.map((v, i) => {
                const e = variantErrs[i];
                return (
                  <div key={i} className="ad-var">
                    <Field label={`Biến thể ${i + 1}`} required error={show(e.name)}>
                      <Input value={v.name} invalid={!!show(e.name)} aria-invalid={!!show(e.name)} onChange={(x) => setV(i, "name", x.target.value)} placeholder="Ví dụ: M" />
                    </Field>
                    <Field label="Giá" hint="đồng" error={show(e.price)}>
                      <Input type="number" min={0} inputMode="numeric" value={v.price} invalid={!!show(e.price)} aria-invalid={!!show(e.price)} onChange={(x) => setV(i, "price", x.target.value)} />
                    </Field>
                    <Field label="Giá hiển thị" error={show(e.display)}>
                      <Input type="number" min={0} inputMode="numeric" value={v.display} invalid={!!show(e.display)} aria-invalid={!!show(e.display)} onChange={(x) => setV(i, "display", x.target.value)} />
                    </Field>
                    <Field label="Số lượng" required error={show(e.qty)}>
                      <Input type="number" min={0} inputMode="numeric" value={v.qty} invalid={!!show(e.qty)} aria-invalid={!!show(e.qty)} onChange={(x) => setV(i, "qty", x.target.value)} />
                    </Field>
                    {variants.length > 1 && <IconButton icon="xl" label={`Bỏ biến thể ${i + 1}`} onClick={() => setVariants(variants.filter((_, j) => j !== i))} />}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
        <Card className="ad-sum">
          <div className="card-h">
            <span className="h3">Tóm tắt</span>
          </div>
          <div className="card-b stack">
            <b className="ad-sum-name">{name.trim() || "Tên sản phẩm"}</b>
            <span className="ad-sum-price">{!blank(price) && Number.isFinite(Number(price)) ? money(+price) : "—"}</span>
            <span className="cs">{variants.length} biến thể</span>
            <span className="cs">Tổng tồn {totalQty.toLocaleString("vi-VN")}</span>
          </div>
        </Card>
      </div>
    </>
  );
}
