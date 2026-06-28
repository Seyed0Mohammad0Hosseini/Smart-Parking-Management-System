import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { operatorsApi } from '../../api/operators';
import { parkingLotsApi } from '../../api/parkingLots';
import { Operator, ParkingLot } from '../../types';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import SelectField from '../../components/SelectField';
import { ArrowRight, Save, CheckCircle2 } from 'lucide-react';

export const EditOperators: React.FC = () => {
  const navigate = useNavigate();
  const [operators, setOperators] = useState<Operator[]>([]);
  const [parkingLots, setParkingLots] = useState<ParkingLot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editState, setEditState] = useState<Record<string, { parkingLotId: string; shift: string }>>({});
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([operatorsApi.list(), parkingLotsApi.list()])
      .then(([ops, lots]) => {
        setOperators(ops);
        setParkingLots(lots);
        const state: Record<string, { parkingLotId: string; shift: string }> = {};
        ops.forEach(op => { state[op.id] = { parkingLotId: op.parkingLotId || '', shift: op.shift }; });
        setEditState(state);
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  const handleSave = async (op: Operator) => {
    const s = editState[op.id];
    if (!s) return;
    await operatorsApi.update(op.id, { parkingLotId: s.parkingLotId, shift: s.shift as Operator['shift'] });
    setSavedId(op.id);
    setTimeout(() => setSavedId(null), 2000);
  };

  return (
    <div className="flex-1 flex flex-col">
      <PageHeader title="ویرایش و تخصیص اپراتورها">
        <Button variant="outline" icon={<ArrowRight className="h-4 w-4" />} onClick={() => navigate('/admin/operators')}>بازگشت</Button>
      </PageHeader>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center py-20">
          <svg className="animate-spin h-8 w-8 text-parkyar-dark" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
        </div>
      ) : (
        <div className="space-y-4 animate-in fade-in duration-300 max-w-3xl mx-auto w-full">
          {operators.map(op => (
            <div key={op.id} className="bg-white rounded-2xl border border-slate-200 p-6 text-right dir-rtl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  {savedId === op.id && <CheckCircle2 className="h-5 w-5 text-emerald-500 animate-bounce" />}
                  <Button variant="primary" onClick={() => handleSave(op)} icon={<Save className="h-4 w-4" />}>ذخیره</Button>
                </div>
                <h4 className="font-extrabold text-base text-slate-800">{op.name}</h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SelectField label="پارکینگ تخصیص یافته" value={editState[op.id]?.parkingLotId || ''} onChange={(e) => setEditState(prev => ({ ...prev, [op.id]: { ...prev[op.id], parkingLotId: e.target.value } }))} options={[{ value: '', label: 'بدون تخصیص' }, ...parkingLots.map(l => ({ value: l.id, label: l.name }))]} />
                <SelectField label="شیفت کاری" value={editState[op.id]?.shift || 'morning'} onChange={(e) => setEditState(prev => ({ ...prev, [op.id]: { ...prev[op.id], shift: e.target.value } }))} options={[{ value: 'morning', label: 'صبح' }, { value: 'evening', label: 'عصر' }, { value: 'night', label: 'شب' }]} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export default EditOperators;
