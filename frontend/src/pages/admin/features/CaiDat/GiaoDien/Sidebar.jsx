
import { tabs } from "../DungChung/caiDatConstants";

export default function Sidebar({ activeTab, onChange }) {
  return (
    <aside className="h-fit rounded-2xl border border-[#eee5da] bg-white p-3 shadow-sm">
      <p className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-[#b19a82]">
        Danh mục cài đặt
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                active
                  ? "bg-[#5c4033] text-white"
                  : "text-[#765f4e] hover:bg-[#f7f1e9]"
              }`}
            >
              <Icon className="shrink-0 text-lg" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
