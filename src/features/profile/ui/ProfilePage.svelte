<script lang="ts">
  import Icon from "../../../shared/ui/Icon.svelte";
  import LocalizedForm from "../../../shared/ui/LocalizedForm.svelte";
  import Async from "../../../shared/ui/Async.svelte";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { createProfile, saveName } from "../application/profile.svelte";
  import { nameTooShort, unchanged } from "../domain/profile";

  const ui = locale.ui;
  const profile = createProfile();
  const data = $derived(profile.data);
  // null: the field still shows the saved name.
  let draft = $state<string | null>(null);
  let busy = $state(false);
  let notice = $state<string | null>(null);
  let formError = $state<string | null>(null);
  const name = $derived(draft ?? data?.name ?? "");

  async function save(e: Event) {
    e.preventDefault();
    notice = null;
    formError = null;
    if (nameTooShort(name)) { formError = ui("Enter a name of 2 to 80 characters."); return; }
    busy = true;
    const problem = await saveName(profile, name);
    if (problem) formError = problem;
    else { draft = null; notice = ui("Profile saved."); }
    busy = false;
  }
</script>

<section class="admin-page home-page">
  <header class="overview-heading">
    <div>
      <span class="overview-eyebrow">{ui("Account")}</span>
      <h1>{ui("Profile")}</h1>
      <p>{ui("Your account details.")}</p>
    </div>
  </header>
  <Async loading={profile.loading && !data} skeleton="page" error={profile.error} onRetry={profile.reload}>
    {#if data}
      <div class="profile-layout">
        <div class="overview-panel profile-identity">
          <b class="profile-avatar" aria-hidden="true">{data.name.charAt(0).toUpperCase()}</b>
          <div class="profile-who">
            <h2>{data.name}</h2>
            <span>{data.email}</span>
          </div>
        </div>
        <div class="overview-panel profile-card">
          <header><h2>{ui("Account details")}</h2><p>{ui("The name shown in your workspace.")}</p></header>
          <LocalizedForm class="admin-form profile-form" onsubmit={save}>
            {#if formError}<div class="admin-error" role="alert">{formError}</div>{/if}
            <label>{ui("Name")} *<input value={name} oninput={(e) => (draft = e.currentTarget.value)} maxlength={80} required autocomplete="name" /></label>
            <label>{ui("Email")}<input value={data.email} readonly disabled /></label>
            <div class="profile-actions">
              {#if notice}<span class="profile-saved" role="status"><Icon name="check" size={14} /> {notice}</span>{/if}
              <button class="admin-button" type="submit" disabled={busy || unchanged(name, data.name)}>{busy ? ui("Saving...") : ui("Save changes")}</button>
            </div>
          </LocalizedForm>
        </div>
      </div>
    {/if}
  </Async>
</section>
