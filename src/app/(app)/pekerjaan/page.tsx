import {redirect} from 'next/navigation';

/** /pekerjaan tidak punya isi sendiri; menu pertamanya adalah Worklist. */
export default function PekerjaanPage() {
  redirect('/pekerjaan/worklist');
}
