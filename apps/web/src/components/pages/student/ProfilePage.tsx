'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { CameraIcon, CheckCircleIcon, FloppyDiskIcon } from '@phosphor-icons/react';
import { StudentShell } from '@/components/layout';
import { ProfileIllustration } from '@/components/student/ProfileIllustration';
import { Alert, Avatar, Button, Card, Input, Select } from '@/components/ui';
import { Separator } from '@/components/ui/shadcn/separator';
import { useAuth } from '@/hooks/useAuth';

const ACADEMIC_YEAR_OPTIONS = [
  { value: 'DFGSM2 (2e année)', label: 'DFGSM2 (2e année)' },
  { value: 'DFGSM3 (3e année)', label: 'DFGSM3 (3e année)' },
  { value: 'DFASM1 (4e année)', label: 'DFASM1 (4e année)' },
  { value: 'DFASM2 (5e année)', label: 'DFASM2 (5e année)' },
  { value: 'DFASM3 (6e année)', label: 'DFASM3 (6e année)' },
  { value: 'Internat / Résidanat', label: 'Internat / Résidanat' },
];

const TEACHER_TITLE_OPTIONS = [
  { value: 'Professeure des Universités (PU-PH)', label: 'Professeure des Universités (PU-PH)' },
  { value: 'Professeur des Universités (PU-PH)', label: 'Professeur des Universités (PU-PH)' },
  { value: 'Maître de conférences (MCU-PH)', label: 'Maître de conférences (MCU-PH)' },
  { value: 'Chef de clinique - Assistant (CCA)', label: 'Chef de clinique - Assistant (CCA)' },
  { value: 'Praticien hospitalier (PH)', label: 'Praticien hospitalier (PH)' },
  { value: 'Enseignant chercheur', label: 'Enseignant chercheur' },
];

const STRINGS = {
  fr: {
    changePhoto: 'Changer la photo',
    remove: 'Supprimer',
    saveChanges: 'Enregistrer les modifications',
  },
  ar: {
    changePhoto: 'تغيير الصورة',
    remove: 'حذف',
    saveChanges: 'حفظ التعديلات',
  },
} as const;

export const ProfilePage: React.FC = () => {
  const { user, updateUser } = useAuth();
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const isTeacher = user?.role === 'teacher';

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [university, setUniversity] = useState(user?.university || '');
  const [specialty, setSpecialty] = useState(
    user?.specialty || (isTeacher ? 'Cardiologie' : 'Médecine générale')
  );
  const [academicLevel, setAcademicLevel] = useState(
    user?.academicLevel ||
      (isTeacher ? 'Professeure des Universités (PU-PH)' : 'DFASM2 (5e année)')
  );
  const [serialNumber, setSerialNumber] = useState(user?.professionalSerialNumber || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [savedNotice, setSavedNotice] = useState(false);

  const fullName =
    `${firstName} ${lastName}`.trim() ||
    (isTeacher ? 'Enseignant MedHQ' : 'Étudiant MedHQ');

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        setSavedNotice(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    updateUser({
      ...user,
      firstName: firstName.trim() || user.firstName,
      lastName: lastName.trim() || user.lastName,
      university: university.trim() || user.university,
      specialty: specialty.trim() || user.specialty,
      academicLevel,
      professionalSerialNumber: isTeacher
        ? serialNumber.trim() || user.professionalSerialNumber
        : user.professionalSerialNumber,
      avatarUrl: avatarUrl || undefined,
    });
    setSavedNotice(true);
  };

  return (
    <StudentShell
      title="Mon profil"
      subtitle={
        isTeacher
          ? 'Consultez et mettez à jour votre profil enseignant et vos informations hospitalo-universitaires.'
          : 'Consultez et mettez à jour vos informations universitaires.'
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--space-8)] items-center">
        <div className="lg:col-span-7">
          <Card variant="default" padding="lg">
            <form onSubmit={handleSave} className="flex flex-col gap-[var(--space-6)]">
              {/* Photo & Identity Summary */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-[var(--space-5)]">
                <div className="relative shrink-0">
                  <Avatar name={fullName} src={avatarUrl || undefined} size="lg" />
                </div>

                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold text-ink-primary truncate">{fullName}</h2>
                  <p className="text-sm text-ink-secondary truncate">{user?.email}</p>
                  <div className="mt-[var(--space-3)] flex flex-wrap items-center gap-[var(--space-2)]">
                    <label className="inline-flex items-center gap-2 px-[var(--space-3)] py-[var(--space-2)] rounded-[var(--radius-sm)] border border-line-default bg-surface-primary hover:bg-surface-secondary text-xs font-semibold text-ink-primary cursor-pointer origami-transition">
                      <CameraIcon className="h-3.5 w-3.5 text-brand-azure" />
                      <span>{t.changePhoto}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={handlePhotoChange}
                      />
                    </label>
                    {avatarUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setAvatarUrl('');
                          setSavedNotice(false);
                        }}
                      >
                        {t.remove}
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              {savedNotice && (
                <Alert variant="success" title="Profil enregistré">
                  {isTeacher
                    ? 'Votre profil enseignant a été mis à jour.'
                    : 'Vos informations académiques ont été mises à jour.'}
                </Alert>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
                <Input
                  label="Prénom"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    setSavedNotice(false);
                  }}
                  required
                />
                <Input
                  label="Nom"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    setSavedNotice(false);
                  }}
                  required
                />
              </div>

              <Input
                label={
                  isTeacher
                    ? 'CHU / Université / Établissement de rattachement'
                    : 'Université / Faculté de médecine'
                }
                placeholder={
                  isTeacher
                    ? 'Ex. Université Claude Bernard Lyon 1 · Hospices Civils de Lyon'
                    : 'Ex. Faculté de Médecine · Université Paris Cité'
                }
                value={university}
                onChange={(e) => {
                  setUniversity(e.target.value);
                  setSavedNotice(false);
                }}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
                <Input
                  label={isTeacher ? 'Spécialité médicale enseignée' : 'Spécialité / Filière'}
                  placeholder="Ex. Médecine générale, Cardiologie..."
                  value={specialty}
                  onChange={(e) => {
                    setSpecialty(e.target.value);
                    setSavedNotice(false);
                  }}
                />
                <Select
                  label={isTeacher ? 'Grade / Titre académique' : 'Année universitaire'}
                  value={academicLevel}
                  onChange={(e) => {
                    setAcademicLevel(e.target.value);
                    setSavedNotice(false);
                  }}
                  options={isTeacher ? TEACHER_TITLE_OPTIONS : ACADEMIC_YEAR_OPTIONS}
                />
              </div>

              {isTeacher && (
                <Input
                  label="Numéro d’accréditation / RPPS"
                  placeholder="Ex. RPPS-10004829134"
                  value={serialNumber}
                  onChange={(e) => {
                    setSerialNumber(e.target.value);
                    setSavedNotice(false);
                  }}
                />
              )}

              <div className="pt-[var(--space-2)] flex items-center justify-end gap-[var(--space-3)]">
                <Button
                  type="submit"
                  variant="primary"
                  leftIcon={
                    savedNotice ? (
                      <CheckCircleIcon className="h-4 w-4" />
                    ) : (
                      <FloppyDiskIcon className="h-4 w-4" />
                    )
                  }
                >
                  {t.saveChanges}
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <div className="lg:col-span-5 flex items-center justify-center py-[var(--space-4)]">
          <ProfileIllustration />
        </div>
      </div>
    </StudentShell>
  );
};

export default ProfilePage;
