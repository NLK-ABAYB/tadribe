import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import type { Tables } from '@/types/supabase'

export function MemberSelect({ id, members }: { id: string; members: Tables<'profiles'>[] }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Personne *</Label>
      <Select id={id} name="profile_id" required defaultValue="">
        <option value="" disabled>Choisir…</option>
        {members.filter((m) => m.is_active !== false).map((m) => (
          <option key={m.id} value={m.id}>{m.first_name} {m.last_name}</option>
        ))}
      </Select>
    </div>
  )
}
