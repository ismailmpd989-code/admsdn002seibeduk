import React from 'react';
import { useApp } from '../../context/AppContext';
import { SchoolLogo } from './SchoolLogo';

interface PrintKopSuratProps {
  judulDokumen?: string;
  nomorDokumen?: string;
}

export const PrintKopSurat: React.FC<PrintKopSuratProps> = ({ judulDokumen, nomorDokumen }) => {
  const { schoolProfile } = useApp();

  return (
    <div className="hidden print:block mb-6 text-black print-avoid-break">
      <div className="flex items-center justify-between pb-3 border-b-2 border-black">
        <div className="w-20 h-20 flex items-center justify-center shrink-0">
          <SchoolLogo className="w-18 h-18" />
        </div>

        <div className="text-center flex-1 px-4">
          <p className="text-xs uppercase tracking-widest font-semibold">PEMERINTAH KOTA BATAM</p>
          <p className="text-xs uppercase tracking-wider font-semibold">DINAS PENDIDIKAN</p>
          <h1 className="text-lg font-bold uppercase tracking-tight">{schoolProfile.namaSekolah}</h1>
          <p className="text-[11px] text-gray-700 leading-tight">
            NPSN: {schoolProfile.npsn} · Akreditasi: {schoolProfile.akreditasi}
          </p>
          <p className="text-[10px] text-gray-600 leading-tight">
            {schoolProfile.alamat}, Kel. {schoolProfile.kelurahan}, Kec. {schoolProfile.kecamatan}, {schoolProfile.kotaKabupaten}, {schoolProfile.provinsi} {schoolProfile.kodePos}
          </p>
          <p className="text-[10px] text-gray-600 leading-tight">
            Telp: {schoolProfile.telepon} · Website: {schoolProfile.website} · Email: {schoolProfile.email}
          </p>
        </div>

        <div className="w-20 h-20 flex items-center justify-center shrink-0">
          <div className="w-14 h-14 border border-black flex flex-col items-center justify-center text-[9px] font-bold text-center leading-tight">
            <span>RESMI</span>
            <span>DISDIK</span>
            <span>BATAM</span>
          </div>
        </div>
      </div>
      {/* Double line under kop */}
      <div className="border-b border-black mt-0.5 mb-4"></div>

      {judulDokumen && (
        <div className="text-center my-4">
          <h2 className="text-base font-bold uppercase underline tracking-wide">{judulDokumen}</h2>
          {nomorDokumen && <p className="text-xs font-mono">Nomor: {nomorDokumen}</p>}
        </div>
      )}
    </div>
  );
};
