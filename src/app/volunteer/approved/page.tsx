import { redirect } from 'next/navigation';

export default function VolunteerApprovedRedirectPage() {
  redirect('/volunteer/dashboard');
}
