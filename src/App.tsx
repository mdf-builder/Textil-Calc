import React, { useState, useEffect, useMemo } from 'react';
import { 
  Scale, 
  Ruler, 
  Package, 
  History, 
  Settings, 
  Plus, 
  Trash2, 
  Calculator,
  ArrowRightLeft,
  ChevronRight,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Fabric, ConversionHistory, PackageHistory } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'fabric' | 'package' | 'settings' | 'history'>('fabric');
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [history, setHistory] = useState<{ conversions: ConversionHistory[], packages: PackageHistory[] }>({ conversions: [], packages: [] });

  // Fabric Conversion State
  const [selectedFabricId, setSelectedFabricId] = useState<string>('');
  const [kg, setKg] = useState<string>('');
  const [costPerKg, setCostPerKg] = useState<string>('');
  
  // Package Conversion State
  const [packageName, setPackageName] = useState<string>('');
  const [packageQty, setPackageQty] = useState<string>('');
  const [unitsPerPackage, setUnitsPerPackage] = useState<string>('');
  const [totalCost, setTotalCost] = useState<string>('');

  // Settings State
  const [newFabric, setNewFabric] = useState({ name: '', width: '', grammage: '' });

  useEffect(() => {
    fetchFabrics();
    fetchHistory();
  }, []);

  const fetchFabrics = async () => {
    const res = await fetch('/api/fabrics');
    const data = await res.json();
    setFabrics(data);
  };

  const fetchHistory = async () => {
    const res = await fetch('/api/history');
    const data = await res.json();
    setHistory(data);
  };

  const handleAddFabric = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFabric.name || !newFabric.width || !newFabric.grammage) return;
    
    await fetch('/api/fabrics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newFabric.name,
        width: parseFloat(newFabric.width),
        grammage: parseFloat(newFabric.grammage)
      })
    });
    setNewFabric({ name: '', width: '', grammage: '' });
    fetchFabrics();
  };

  const handleDeleteFabric = async (id: number) => {
    await fetch(`/api/fabrics/${id}`, { method: 'DELETE' });
    fetchFabrics();
  };

  // Calculations
  const fabricResult = useMemo(() => {
    const fabric = fabrics.find(f => f.id.toString() === selectedFabricId);
    if (!fabric || !kg) return null;

    const kgVal = parseFloat(kg);
    const costKgVal = parseFloat(costPerKg) || 0;

    // Weight of 1 meter = Width * Grammage / 1000
    const weightPerMeter = (fabric.width * fabric.grammage) / 1000;
    const meters = kgVal / weightPerMeter;
    const totalCostVal = kgVal * costKgVal;
    const costPerMeter = meters > 0 ? totalCostVal / meters : 0;

    return {
      meters: meters.toFixed(2),
      costPerMeter: costPerMeter.toFixed(2),
      totalCost: totalCostVal.toFixed(2),
      weightPerMeter: weightPerMeter.toFixed(3)
    };
  }, [selectedFabricId, kg, costPerKg, fabrics]);

  const packageResult = useMemo(() => {
    if (!packageQty || !unitsPerPackage) return null;

    const pQty = parseFloat(packageQty);
    const uPerP = parseFloat(unitsPerPackage);
    const tCost = parseFloat(totalCost) || 0;

    const totalUnits = pQty * uPerP;
    const costPerUnit = totalUnits > 0 ? tCost / totalUnits : 0;

    return {
      totalUnits,
      costPerUnit: costPerUnit.toFixed(2)
    };
  }, [packageQty, unitsPerPackage, totalCost]);

  const saveFabricConversion = async () => {
    if (!fabricResult) return;
    const fabric = fabrics.find(f => f.id.toString() === selectedFabricId);
    await fetch('/api/history/conversion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fabric_name: fabric?.name,
        kg: parseFloat(kg),
        meters: parseFloat(fabricResult.meters),
        cost_per_kg: parseFloat(costPerKg) || 0,
        cost_per_meter: parseFloat(fabricResult.costPerMeter)
      })
    });
    fetchHistory();
    // Reset inputs
    setKg('');
    setCostPerKg('');
  };

  const savePackageConversion = async () => {
    if (!packageResult) return;
    await fetch('/api/history/package', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: packageName || 'Insumo',
        package_qty: parseFloat(packageQty),
        units_per_package: parseFloat(unitsPerPackage),
        total_cost: parseFloat(totalCost) || 0,
        cost_per_unit: parseFloat(packageResult.costPerUnit)
      })
    });
    fetchHistory();
    // Reset inputs
    setPackageName('');
    setPackageQty('');
    setUnitsPerPackage('');
    setTotalCost('');
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Sidebar */}
      <nav className="w-full md:w-64 bg-white border-r border-zinc-200 p-4 flex flex-col gap-2">
        <div className="flex items-center gap-2 px-2 py-4 mb-4">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <Calculator className="text-white w-6 h-6" />
          </div>
          <h1 className="font-bold text-xl tracking-tight">TêxtilCalc</h1>
        </div>

        <NavItem 
          active={activeTab === 'fabric'} 
          onClick={() => setActiveTab('fabric')} 
          icon={<Scale size={20} />} 
          label="Tecidos (KG → MT)" 
        />
        <NavItem 
          active={activeTab === 'package'} 
          onClick={() => setActiveTab('package')} 
          icon={<Package size={20} />} 
          label="Pacotes → Unid." 
        />
        <NavItem 
          active={activeTab === 'history'} 
          onClick={() => setActiveTab('history')} 
          icon={<History size={20} />} 
          label="Histórico" 
        />
        <div className="mt-auto pt-4 border-t border-zinc-100">
          <NavItem 
            active={activeTab === 'settings'} 
            onClick={() => setActiveTab('settings')} 
            icon={<Settings size={20} />} 
            label="Configurações" 
          />
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 bg-zinc-50 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
          <AnimatePresence mode="wait">
            {activeTab === 'fabric' && (
              <motion.div
                key="fabric"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <header>
                  <h2 className="text-2xl font-bold text-zinc-900">Conversão de Tecidos</h2>
                  <p className="text-zinc-500">Calcule metros e custos a partir do peso em KG.</p>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white p-6 rounded-2xl border border-zinc-200 card-shadow space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">Tipo de Tecido</label>
                      <select 
                        className="input-field"
                        value={selectedFabricId}
                        onChange={(e) => setSelectedFabricId(e.target.value)}
                      >
                        <option value="">Selecione um tecido...</option>
                        {fabrics.map(f => (
                          <option key={f.id} value={f.id}>{f.name} ({f.width}m | {f.grammage}g/m²)</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">Peso (KG)</label>
                        <input 
                          type="number" 
                          step="0.01"
                          className="input-field" 
                          placeholder="0.00"
                          value={kg}
                          onChange={(e) => setKg(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">Custo por KG (R$)</label>
                        <input 
                          type="number" 
                          step="0.01"
                          className="input-field" 
                          placeholder="0.00"
                          value={costPerKg}
                          onChange={(e) => setCostPerKg(e.target.value)}
                        />
                      </div>
                    </div>

                    <button 
                      onClick={saveFabricConversion}
                      disabled={!fabricResult}
                      className="btn-primary w-full flex items-center justify-center gap-2"
                    >
                      <Plus size={18} /> Salvar no Histórico
                    </button>
                  </div>

                  <div className="bg-indigo-600 p-6 rounded-2xl text-white card-shadow flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 opacity-80">
                        <Ruler size={20} />
                        <span className="text-sm font-medium uppercase tracking-wider">Resultado Estimado</span>
                      </div>
                      
                      <div className="space-y-1">
                        <div className="text-5xl font-bold tracking-tight">
                          {fabricResult ? fabricResult.meters : '0.00'}
                          <span className="text-2xl font-normal ml-2 opacity-70">mt</span>
                        </div>
                        <p className="text-indigo-100 text-sm">Comprimento total baseado na gramatura</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-8 pt-6 border-t border-white/20">
                      <div>
                        <p className="text-xs text-indigo-200 uppercase font-bold tracking-widest mb-1">Custo por Metro</p>
                        <p className="text-xl font-semibold">R$ {fabricResult ? fabricResult.costPerMeter : '0.00'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-indigo-200 uppercase font-bold tracking-widest mb-1">Custo Total</p>
                        <p className="text-xl font-semibold">R$ {fabricResult ? fabricResult.totalCost : '0.00'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {selectedFabricId && (
                  <div className="bg-zinc-100 p-4 rounded-xl flex items-start gap-3 border border-zinc-200">
                    <Info className="text-zinc-400 shrink-0 mt-0.5" size={18} />
                    <div className="text-sm text-zinc-600">
                      <p className="font-medium text-zinc-800">Detalhes do Tecido Selecionado</p>
                      <p>Largura: {fabrics.find(f => f.id.toString() === selectedFabricId)?.width}m</p>
                      <p>Gramatura: {fabrics.find(f => f.id.toString() === selectedFabricId)?.grammage}g/m²</p>
                      <p>Peso por metro linear: {fabricResult?.weightPerMeter} kg/mt</p>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'package' && (
              <motion.div
                key="package"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <header>
                  <h2 className="text-2xl font-bold text-zinc-900">Conversão de Pacotes</h2>
                  <p className="text-zinc-500">Calcule o custo unitário de aviamentos e insumos.</p>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white p-6 rounded-2xl border border-zinc-200 card-shadow space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">Nome do Insumo (opcional)</label>
                      <input 
                        type="text" 
                        className="input-field" 
                        placeholder="Ex: Botão, Zíper, Linha..."
                        value={packageName}
                        onChange={(e) => setPackageName(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">Qtd. de Pacotes</label>
                        <input 
                          type="number" 
                          className="input-field" 
                          placeholder="0"
                          value={packageQty}
                          onChange={(e) => setPackageQty(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">Unid. por Pacote</label>
                        <input 
                          type="number" 
                          className="input-field" 
                          placeholder="0"
                          value={unitsPerPackage}
                          onChange={(e) => setUnitsPerPackage(e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">Custo Total (R$)</label>
                      <input 
                        type="number" 
                        step="0.01"
                        className="input-field" 
                        placeholder="0.00"
                        value={totalCost}
                        onChange={(e) => setTotalCost(e.target.value)}
                      />
                    </div>

                    <button 
                      onClick={savePackageConversion}
                      disabled={!packageResult}
                      className="btn-primary w-full flex items-center justify-center gap-2"
                    >
                      <Plus size={18} /> Salvar no Histórico
                    </button>
                  </div>

                  <div className="bg-emerald-600 p-6 rounded-2xl text-white card-shadow flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 opacity-80">
                        <ArrowRightLeft size={20} />
                        <span className="text-sm font-medium uppercase tracking-wider">Custo Unitário</span>
                      </div>
                      
                      <div className="space-y-1">
                        <div className="text-5xl font-bold tracking-tight">
                          <span className="text-2xl font-normal mr-2 opacity-70 text-emerald-200">R$</span>
                          {packageResult ? packageResult.costPerUnit : '0.00'}
                        </div>
                        <p className="text-emerald-100 text-sm">Custo por unidade individual</p>
                      </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-white/20">
                      <p className="text-xs text-emerald-200 uppercase font-bold tracking-widest mb-1">Total de Unidades</p>
                      <p className="text-xl font-semibold">{packageResult ? packageResult.totalUnits : '0'} unidades</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'history' && (
              <motion.div
                key="history"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <header>
                  <h2 className="text-2xl font-bold text-zinc-900">Histórico de Cálculos</h2>
                  <p className="text-zinc-500">Últimas conversões realizadas.</p>
                </header>

                <div className="space-y-6">
                  <section>
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <Scale size={18} className="text-indigo-600" /> Tecidos
                    </h3>
                    <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-zinc-50 border-bottom border-zinc-200">
                          <tr>
                            <th className="px-4 py-3 font-semibold text-zinc-600">Tecido</th>
                            <th className="px-4 py-3 font-semibold text-zinc-600">Peso (KG)</th>
                            <th className="px-4 py-3 font-semibold text-zinc-600">Metros</th>
                            <th className="px-4 py-3 font-semibold text-zinc-600">Custo/MT</th>
                            <th className="px-4 py-3 font-semibold text-zinc-600 text-right">Data</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {history.conversions.map(h => (
                            <tr key={h.id} className="hover:bg-zinc-50 transition-colors">
                              <td className="px-4 py-3 font-medium">{h.fabric_name}</td>
                              <td className="px-4 py-3">{h.kg} kg</td>
                              <td className="px-4 py-3">{h.meters} mt</td>
                              <td className="px-4 py-3 text-indigo-600 font-medium">R$ {h.cost_per_meter}</td>
                              <td className="px-4 py-3 text-zinc-400 text-right">{new Date(h.timestamp).toLocaleDateString()}</td>
                            </tr>
                          ))}
                          {history.conversions.length === 0 && (
                            <tr>
                              <td colSpan={5} className="px-4 py-8 text-center text-zinc-400 italic">Nenhum registro encontrado.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section>
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <Package size={18} className="text-emerald-600" /> Pacotes
                    </h3>
                    <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-zinc-50 border-bottom border-zinc-200">
                          <tr>
                            <th className="px-4 py-3 font-semibold text-zinc-600">Insumo</th>
                            <th className="px-4 py-3 font-semibold text-zinc-600">Pacotes</th>
                            <th className="px-4 py-3 font-semibold text-zinc-600">Unid/Pct</th>
                            <th className="px-4 py-3 font-semibold text-zinc-600">Custo/Unid</th>
                            <th className="px-4 py-3 font-semibold text-zinc-600 text-right">Data</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {history.packages.map(h => (
                            <tr key={h.id} className="hover:bg-zinc-50 transition-colors">
                              <td className="px-4 py-3 font-medium">{h.name}</td>
                              <td className="px-4 py-3">{h.package_qty}</td>
                              <td className="px-4 py-3">{h.units_per_package}</td>
                              <td className="px-4 py-3 text-emerald-600 font-medium">R$ {h.cost_per_unit}</td>
                              <td className="px-4 py-3 text-zinc-400 text-right">{new Date(h.timestamp).toLocaleDateString()}</td>
                            </tr>
                          ))}
                          {history.packages.length === 0 && (
                            <tr>
                              <td colSpan={5} className="px-4 py-8 text-center text-zinc-400 italic">Nenhum registro encontrado.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              </motion.div>
            )}

            {activeTab === 'settings' && (
              <motion.div
                key="settings"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <header>
                  <h2 className="text-2xl font-bold text-zinc-900">Configurações de Tecidos</h2>
                  <p className="text-zinc-500">Gerencie os tipos de tecidos e suas especificações.</p>
                </header>

                <div className="bg-white p-6 rounded-2xl border border-zinc-200 card-shadow">
                  <h3 className="text-lg font-semibold mb-4">Adicionar Novo Tecido</h3>
                  <form onSubmit={handleAddFabric} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div className="md:col-span-1">
                      <label className="block text-sm font-medium text-zinc-700 mb-1">Nome</label>
                      <input 
                        type="text" 
                        required
                        className="input-field" 
                        placeholder="Ex: Viscose"
                        value={newFabric.name}
                        onChange={(e) => setNewFabric({...newFabric, name: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">Largura (m)</label>
                      <input 
                        type="number" 
                        step="0.01"
                        required
                        className="input-field" 
                        placeholder="1.60"
                        value={newFabric.width}
                        onChange={(e) => setNewFabric({...newFabric, width: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">Gramatura (g/m²)</label>
                      <input 
                        type="number" 
                        required
                        className="input-field" 
                        placeholder="180"
                        value={newFabric.grammage}
                        onChange={(e) => setNewFabric({...newFabric, grammage: e.target.value})}
                      />
                    </div>
                    <button type="submit" className="btn-primary flex items-center justify-center gap-2">
                      <Plus size={18} /> Adicionar
                    </button>
                  </form>
                </div>

                <div className="bg-white rounded-2xl border border-zinc-200 card-shadow overflow-hidden">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-zinc-50 border-bottom border-zinc-200">
                      <tr>
                        <th className="px-4 py-3 font-semibold text-zinc-600">Nome</th>
                        <th className="px-4 py-3 font-semibold text-zinc-600">Largura</th>
                        <th className="px-4 py-3 font-semibold text-zinc-600">Gramatura</th>
                        <th className="px-4 py-3 font-semibold text-zinc-600 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {fabrics.map(f => (
                        <tr key={f.id} className="hover:bg-zinc-50 transition-colors">
                          <td className="px-4 py-3 font-medium">{f.name}</td>
                          <td className="px-4 py-3">{f.width} m</td>
                          <td className="px-4 py-3">{f.grammage} g/m²</td>
                          <td className="px-4 py-3 text-right">
                            <button 
                              onClick={() => handleDeleteFabric(f.id)}
                              className="text-red-500 hover:text-red-700 p-1 rounded-md hover:bg-red-50 transition-colors"
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {fabrics.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-4 py-8 text-center text-zinc-400 italic">Nenhum tecido cadastrado.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`
        flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all
        ${active 
          ? 'bg-indigo-50 text-indigo-700' 
          : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'}
      `}
    >
      <span className={active ? 'text-indigo-600' : 'text-zinc-400'}>
        {icon}
      </span>
      {label}
      {active && <ChevronRight size={16} className="ml-auto opacity-50" />}
    </button>
  );
}
