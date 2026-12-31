import signature from "@/assets/firma-lorena.webp";
import logo from "@/assets/logo-certificado.webp";
import monogram from "@/assets/monograma-certificado.webp";

type CertificateSheetProps = {
  fullName: string;
  courseTitle: string;
  date: string;
  code: string;
};

/** Tamaño de letra que evita que un nombre o título largo se salga de la hoja. */
function fitSize(text: string, max: number, min: number, comfortable: number) {
  return Math.max(min, Math.min(max, (max * comfortable) / Math.max(text.length, 1)));
}

function Corner({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 300 220"
      aria-hidden="true"
      className={`absolute w-[26cqw] ${className}`}
      fill="none"
    >
      <path d="M0 0H300C228 14 172 38 128 80C84 122 44 158 0 176Z" fill="#c9a869" />
      <path d="M0 0H274C208 14 156 36 114 74C74 112 38 142 0 158Z" fill="#342c26" />
      <path d="M0 194C52 174 96 136 142 94C186 54 236 32 300 20" stroke="#c9a869" />
    </svg>
  );
}

/** Hoja del certificado. Todo se mide en cqw para que se vea igual en pantalla y en el PDF. */
export function CertificateSheet({ fullName, courseTitle, date, code }: CertificateSheetProps) {
  return (
    <div className="certificate-sheet @container relative mx-auto aspect-[297/210] w-full max-w-5xl overflow-hidden bg-[#fdfbf8] text-[#342c26] shadow-xl">
      <Corner className="left-0 top-0" />
      <Corner className="bottom-0 right-0 rotate-180" />
      <img
        src={monogram}
        alt=""
        className="absolute left-1/2 top-1/2 h-[52cqw] -translate-x-1/2 -translate-y-1/2 opacity-[0.045]"
      />
      <div className="absolute inset-[2.4cqw] border border-[#c9a869]" />
      <div className="absolute inset-[3cqw] border border-[#c9a869]/40" />

      <div className="relative flex h-full flex-col items-center px-[11cqw] pb-[6.2cqw] pt-[5cqw] text-center">
        <img
          src={logo}
          alt="Mg. Lorena Bahos · Academia y Centro de Belleza Integral"
          className="size-[15cqw]"
        />
        <h1 className="mt-[1.6cqw] pl-[0.2em] text-[5.6cqw] uppercase leading-none tracking-[0.2em]">
          Certificado
        </h1>
        <p className="mt-[0.7cqw] font-serif text-[2.4cqw] italic leading-none text-[#8a6a2f]">
          de finalización
        </p>

        <p className="mt-[2.4cqw] text-[1.45cqw] text-[#6b5f55]">Se otorga con orgullo a</p>
        <p
          className="mt-[0.5cqw] max-w-full text-balance font-serif italic leading-[1.1]"
          style={{ fontSize: `${fitSize(fullName, 5.2, 2.6, 30)}cqw` }}
        >
          {fullName}
        </p>
        <div className="mt-[1cqw] flex w-[46cqw] items-center gap-[1cqw]" aria-hidden="true">
          <span className="h-px flex-1 bg-[#c9a869]" />
          <span className="size-[0.8cqw] rotate-45 bg-[#c9a869]" />
          <span className="h-px flex-1 bg-[#c9a869]" />
        </div>

        <p className="mt-[1.4cqw] text-[1.45cqw] text-[#6b5f55]">
          por completar y aprobar satisfactoriamente el curso
        </p>
        <p
          className="mt-[0.6cqw] text-balance font-serif font-medium leading-[1.15]"
          style={{ fontSize: `${fitSize(courseTitle, 3.1, 2, 46)}cqw` }}
        >
          {courseTitle}
        </p>

        <div className="mt-auto grid w-full grid-cols-3 items-end text-[1.3cqw] leading-[1.4]">
          <div className="pb-[1.82cqw]">
            <p className="font-medium">{date}</p>
            <p className="mx-auto mt-[0.5cqw] w-[17cqw] border-t border-[#c9a869] pt-[0.5cqw] text-[#6b5f55]">
              Fecha
            </p>
          </div>
          <div>
            <img
              src={signature}
              alt="Firma de Deicy Lorena Bahos"
              className="mx-auto w-[23cqw] max-w-none"
            />
            <div className="mx-auto mt-[0.3cqw] w-[23cqw] border-t border-[#c9a869] pt-[0.5cqw]">
              <p className="font-medium">Mg. Lorena Bahos</p>
              <p className="text-[#6b5f55]">Directora académica</p>
            </div>
          </div>
          <div className="pb-[1.82cqw]">
            <p className="font-medium">{code}</p>
            <p className="mx-auto mt-[0.5cqw] w-[17cqw] border-t border-[#c9a869] pt-[0.5cqw] text-[#6b5f55]">
              Código
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
