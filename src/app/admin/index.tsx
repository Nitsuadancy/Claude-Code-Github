import { router } from 'expo-router';
import { View } from 'react-native';

import { AdminBarRow, AdminRow, AdminState, AdminTile } from '@/components/admin-ui';
import { FormSection } from '@/components/form-bits';
import { FormScreen } from '@/components/form-screen';
import { usePullToRefresh } from '@/components/pull-to-refresh';
import { Body } from '@/components/ui';
import { stateName } from '@/data/regions';
import { isOverdue, waitingFor } from '@/lib/admin';
import { loadDemand, loadHelpRequests, loadKitchensToReview, loadReports } from '@/lib/remote/admin';
import { supabase } from '@/lib/supabase';
import { useLoad } from '@/lib/use-load';
import { lookupZip, placeLabel } from '@/lib/zips';
import { useStore } from '@/state/store';

/** The Manna team's home: what's waiting, and where people want Manna next. */
export default function TeamTools() {
  const { state } = useStore();
  const db = supabase;
  const allowed = !!db && !!state.user?.isAdmin;
  const { data, error, loading, reload } = useLoad(
    allowed
      ? async () => {
          const [kitchens, help, reports, demand] = await Promise.all([
            loadKitchensToReview(db),
            loadHelpRequests(db),
            loadReports(db),
            loadDemand(db),
          ]);
          return { kitchens, help, reports, demand };
        }
      : null,
  );
  const refresh = usePullToRefresh(reload);

  if (!allowed) {
    return (
      <FormScreen title="Manna team">
        <Body muted>Team tools work with the backend switched on, for Manna team accounts (docs/GO_LIVE.md).</Body>
      </FormScreen>
    );
  }

  const now = new Date();
  const overdueHelp = data?.help.filter((h) => isOverdue(h.createdAt, now)).length ?? 0;
  const most = Math.max(1, ...(data?.demand.areas.map((a) => a.people) ?? []));
  const mostKitchens = Math.max(1, ...(data?.demand.waitingKitchens.map((w) => w.kitchens) ?? []));
  return (
    <FormScreen title="Manna team" refreshControl={refresh}>
      <AdminState loading={loading} error={error} empty={false} emptyText="" />
      {data ? (
        <>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <AdminTile
              icon="lifebuoy"
              title="Help requests"
              detail={overdueHelp ? `${overdueHelp} waiting more than a day` : 'Answer within a day'}
              count={data.help.length}
              onPress={() => router.push('/admin/help')}
            />
            <AdminTile
              icon="flag-outline"
              title="Reports"
              detail="Check within a day"
              count={data.reports.length}
              onPress={() => router.push('/admin/reports')}
            />
          </View>

          <FormSection title="Kitchens to review">
            {data.kitchens.length === 0 ? <Body muted>No kitchens waiting.</Body> : null}
            <View>
              {data.kitchens.map((k) => (
                <AdminRow
                  key={k.id}
                  title={k.name || 'Unnamed kitchen'}
                  detail={`${k.chefName}, ${k.city}, ${k.state}. Sent ${waitingFor(k.createdAt, now)}`}
                  onPress={() => router.push({ pathname: '/admin/kitchen/[id]', params: { id: k.id } })}
                />
              ))}
            </View>
          </FormSection>

          <FormSection title="Where people are waiting" note="ZIP codes with the most people asking for kitchens.">
            {data.demand.areas.length === 0 ? <Body muted>Nobody on a waitlist yet.</Body> : null}
            <View style={{ gap: 18 }}>
              {data.demand.areas.slice(0, 12).map((a) => {
                const place = lookupZip(a.zip);
                return (
                  <AdminBarRow
                    key={a.zip}
                    label={place ? `${placeLabel(place)} ${a.zip}` : a.zip}
                    value={`${a.people} ${a.people === 1 ? 'person' : 'people'}`}
                    share={a.people / most}
                  />
                );
              })}
            </View>
          </FormSection>

          {data.demand.waitingKitchens.length ? (
            <FormSection title="Cooks waiting for their state" note="How to launch a state: docs/STATES.md.">
              <View style={{ gap: 18 }}>
                {data.demand.waitingKitchens.map((w) => (
                  <AdminBarRow
                    key={w.state}
                    label={stateName(w.state)}
                    value={`${w.kitchens} ${w.kitchens === 1 ? 'kitchen' : 'kitchens'}`}
                    share={w.kitchens / mostKitchens}
                  />
                ))}
              </View>
            </FormSection>
          ) : null}
        </>
      ) : null}
    </FormScreen>
  );
}
