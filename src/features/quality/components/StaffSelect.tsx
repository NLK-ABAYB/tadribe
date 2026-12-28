import { Select } from '@/components/ui/select'
import { STAFF_ROLES, type UserRole } from '@/lib/constants'
import { useAuthContext } from '@/features/auth/auth-context'
import { useTeamMembers } from '@/features/settings/hooks/use-settings'

export function StaffSelect(props: React.ComponentProps<typeof Select>) {
  const { profile } = useAuthContext()
  const { data: members } = useTeamMembers(profile?.organization_id)
  const staff = members?.filter((m) => STAFF_ROLES.includes(m.role as UserRole)) ?? []

  return (
    <Select {...props}>
      <option value="">Non attribué</option>
      {staff.map((m) => (
        <option key={m.id} value={m.id}>
          {m.first_name} {m.last_name}
        </option>
      ))}
    </Select>
  )
}
