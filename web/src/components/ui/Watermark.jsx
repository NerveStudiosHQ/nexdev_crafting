const LOGO_URL = 'https://r2.fivemanage.com/R7IAid9kRm2Lfcw4iVs2o/ZEX-dev-banner-1000x1000-removebg-preview.png';

export default function Watermark() {
  return (
    <div className="pointer-events-none absolute bottom-3 right-4 z-50 flex items-center gap-2 select-none opacity-80">
      <img src={LOGO_URL} alt="NEX Development" className="w-7 h-7 object-contain" draggable={false} />
      <div className="flex flex-col leading-none">
        <span className="text-zinc-500 text-[11px]">Created by</span>
        <span className="text-zinc-200 text-[12px] font-semibold mt-1">NEX Development</span>
      </div>
    </div>
  );
}
