import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/supabase'
import { useAuthContext } from '@/features/auth/auth-context'
import { PasswordForm } from '@/features/auth/components/PasswordForm'
import { UnavailabilityCard } from '@/features/calendar/components/UnavailabilityCard'
import { useTrainers } from '@/features/trainers/hooks/use-trainers'
import { useUpdateProfile } from '../hooks/use-settings'

const IMAGE_EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const MAX_AVATAR_BYTES = 2 * 1024 * 1024

export function ProfilePage() {
  const { profile, refreshProfile } = useAuthContext()
  if (!profile) return null

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Mon profil</h1>
      <DetailsCard profile={profile} onSaved={refreshProfile} />
      {profile.role === 'formateur' && <MyUnavailabilities profileId={profile.id} />}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mot de passe</CardTitle>
        </CardHeader>
        <CardContent>
          <PasswordForm />
        </CardContent>
      </Card>
    </div>
  )
}

function MyUnavailabilities({ profileId }: { profileId: string }) {
  const { data: trainers } = useTrainers()
  const trainer = trainers?.find((t) => t.profile_id === profileId)
  return trainer ? <UnavailabilityCard trainerId={trainer.id} /> : null
}

interface DetailsFormData {
  first_name: string
  last_name: string
  phone: string
  job_title: string
}

function DetailsCard({ profile, onSaved }: { profile: Tables<'profiles'>; onSaved: () => Promise<void> }) {
  const updateProfile = useUpdateProfile()
  const [uploading, setUploading] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DetailsFormData>({
    defaultValues: {
      first_name: profile.first_name,
      last_name: profile.last_name,
      phone: profile.phone ?? '',
      job_title: profile.job_title ?? '',
    },
  })

  async function onSubmit(data: DetailsFormData) {
    try {
      await updateProfile.mutateAsync({
        id: profile.id,
        first_name: data.first_name.trim(),
        last_name: data.last_name.trim(),
        phone: data.phone.trim() || null,
        job_title: data.job_title.trim() || null,
      })
      await onSaved()
      toast.success('Profil enregistré')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Le profil n’a pas été enregistré')
    }
  }

  async function handleAvatar(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const extension = IMAGE_EXTENSIONS[file.type]
    if (!extension || file.size > MAX_AVATAR_BYTES) {
      toast.error('Choisissez une image JPG, PNG ou WebP de 2 Mo maximum')
      return
    }
    setUploading(true)
    try {
      const path = `${profile.id}/${crypto.randomUUID()}.${extension}`
      const { error } = await supabase.storage.from('avatars').upload(path, file)
      if (error) throw error
      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      await updateProfile.mutateAsync({ id: profile.id, avatar_url: data.publicUrl })
      await onSaved()
      toast.success('Photo mise à jour')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La photo n’a pas été envoyée')
    } finally {
      setUploading(false)
    }
  }

  const required = { validate: (v: string) => v.trim() !== '' || 'Champ requis' }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Coordonnées</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage src={profile.avatar_url ?? undefined} alt="" />
            <AvatarFallback className="bg-primary font-semibold text-primary-foreground">
              {`${profile.first_name.charAt(0)}${profile.last_name.charAt(0)}`.toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-1">
            <Label htmlFor="avatar">Photo {uploading && '(envoi en cours)'}</Label>
            <Input
              id="avatar"
              type="file"
              accept={Object.keys(IMAGE_EXTENSIONS).join(',')}
              disabled={uploading}
              onChange={handleAvatar}
            />
          </div>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="first_name">Prénom *</Label>
              <Input id="first_name" autoComplete="given-name" {...register('first_name', required)} />
              {errors.first_name && <p className="text-sm text-destructive">{errors.first_name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="last_name">Nom *</Label>
              <Input id="last_name" autoComplete="family-name" {...register('last_name', required)} />
              {errors.last_name && <p className="text-sm text-destructive">{errors.last_name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Téléphone</Label>
              <Input id="phone" type="tel" autoComplete="tel" maxLength={20} {...register('phone')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="job_title">Fonction</Label>
              <Input id="job_title" autoComplete="organization-title" {...register('job_title')} />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">Email de connexion : {profile.email}</p>
          <Button type="submit" disabled={updateProfile.isPending}>
            {updateProfile.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Enregistrer
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
