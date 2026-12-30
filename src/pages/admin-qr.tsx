import { headers } from "next/headers";
import QRCode from "qrcode";
import { PrintButton } from "../staff/print-button";
import { requireRolePage } from "../lib/auth/server";
import { BRAND, RESTAURANT, TABLE_COUNT } from "@brand/config";

export const metadata = { title: "QR codes" };

async function qrSvg(url: string) {
  return QRCode.toString(url, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#261b17", light: "#ffffff" },
  });
}

export default async function QrPage() {
  await requireRolePage("admin", "/admin/qr");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const base = (
    process.env.NEXT_PUBLIC_SITE_URL ?? (host ? `${proto}://${host}` : "")
  ).replace(/\/$/, "");

  const dineIn = BRAND.orderTypes.includes("dine_in");
  const tables = dineIn
    ? Array.from({ length: TABLE_COUNT }, (_, i) => String(i + 1))
    : [];
  const [general, ...perTable] = await Promise.all([
    qrSvg(base),
    ...tables.map((t) => qrSvg(`${base}/?table=${t}`)),
  ]);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="font-display text-3xl font-semibold">QR codes</h1>
          <p className="mt-1 text-sm text-muted">
            Links point to{" "}
            <code className="rounded bg-canvas-dark px-1.5">
              {base || "(unknown)"}
            </code>
            . Set <code>NEXT_PUBLIC_SITE_URL</code> to your final domain before
            printing.
            {dineIn && (
              <>
                {" "}
                Change the number of tables with{" "}
                <code>NEXT_PUBLIC_TABLE_COUNT</code>.
              </>
            )}
          </p>
        </div>
        <PrintButton />
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 print:grid-cols-2 print:gap-6">
        <Tent
          title="Scan to order"
          subtitle={dineIn ? "Takeaway & entrance" : "Boxes, flyers & counter"}
          svg={general}
          url={base}
        />
        {tables.map((t, i) => (
          <Tent
            key={t}
            title={`Table ${t}`}
            subtitle="Scan to order from your seat"
            svg={perTable[i]}
            url={`${base}/?table=${t}`}
          />
        ))}
      </div>
    </>
  );
}

function Tent({
  title,
  subtitle,
  svg,
  url,
}: {
  title: string;
  subtitle: string;
  svg: string;
  url: string;
}) {
  return (
    <figure className="card break-inside-avoid p-5 text-center print:rounded-none print:shadow-none">
      <p className="font-display text-lg font-semibold text-primary">
        {RESTAURANT.name}
      </p>
      <div
        className="mx-auto my-3 aspect-square w-full max-w-48 [&>svg]:size-full"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <figcaption>
        <p className="font-display text-2xl font-semibold">{title}</p>
        <p className="text-sm text-muted">{subtitle}</p>
        <p className="mt-1 break-all text-[10px] text-muted/70 print:hidden">
          {url}
        </p>
      </figcaption>
    </figure>
  );
}
