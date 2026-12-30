import { Code2, Palette } from 'lucide-react';

export type UserRoleView = 'pm' | 'swe';

interface RoleToggleProps {
  role: UserRoleView;
  onChange: (role: UserRoleView) => void;
}

export function RoleToggle({ role, onChange }: RoleToggleProps) {
  return (
    <div
      className="inline-flex items-center rounded-full border border-white/10 bg-[#13151a] p-0.5 text-[10px] font-semibold"
      role="tablist"
      aria-label="Chuyển chế độ Design / Code"
    >
      <button
        type="button"
        role="tab"
        aria-selected={role === 'pm'}
        onClick={() => onChange('pm')}
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition ${
          role === 'pm'
            ? 'bg-white/12 text-[#f3f4f6]'
            : 'text-[#6b7280] hover:text-[#d1d5db]'
        }`}
      >
        <Palette className="h-2.5 w-2.5" />
        <span>Design</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={role === 'swe'}
        onClick={() => onChange('swe')}
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition ${
          role === 'swe'
            ? 'bg-[#4f8cff]/20 text-[#93c5fd]'
            : 'text-[#6b7280] hover:text-[#d1d5db]'
        }`}
      >
        <Code2 className="h-2.5 w-2.5" />
        <span>Code</span>
      </button>
    </div>
  );
}
