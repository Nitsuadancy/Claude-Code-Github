import { AccountSettings } from '@/components/account-settings';
import { Page } from '@/components/page';
import { useMyRestaurant } from '@/state/store';

/** The cook's own details, switching to Foodie, help, legal and sign out. */
export default function ChefAccount() {
  const restaurant = useMyRestaurant();
  return (
    <Page title="Account" ambient={restaurant?.coverUris[0]}>
      <AccountSettings />
    </Page>
  );
}
