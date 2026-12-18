const fs = require('fs');
let code = fs.readFileSync('components/MentorDashboard.tsx', 'utf-8');

// The headers
const oldHeaders = `                          <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[9%] font-extrabold pb-3 pt-3">P1</th>
                          <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[9%] font-extrabold pb-3 pt-3">P2</th>
                          <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[9%] font-extrabold pb-3 pt-3">P3</th>
                          <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[9%] font-extrabold pb-3 pt-3">P4</th>
                          <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[9%] font-extrabold pb-3 pt-3">P5</th>`;

const newHeaders = `                          {periodKeys.map((p) => (
                            <th key={p} className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[9%] font-extrabold pb-3 pt-3">{p}</th>
                          ))}`;

code = code.replace(oldHeaders, newHeaders);

const oldHeaders2 = `                        <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[7%]">P1</th>
                        <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[7%]">P2</th>
                        <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[7%]">P3</th>
                        <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[7%]">P4</th>
                        <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[7%]">P5</th>`;

const newHeaders2 = `                        {periodKeys.map((p) => (
                          <th key={p} className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[7%]">{p}</th>
                        ))}`;

code = code.replace(oldHeaders2, newHeaders2);

fs.writeFileSync('components/MentorDashboard.tsx', code);
