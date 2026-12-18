import { signIn, expect, test } from '../support/fixtures'

// Drafts (#108): a piece with a draft choreography is "in progress" for the athletes, who skip it.
test('athletes skip a piece in progress, editors see the draft', async ({ page, seed }) => {
  const editorPage = page
  const editor = await signIn(editorPage, 'editor')
  const doc = await editor.get<{
    pieces: Array<{ name: string; choreographies: Array<{ id: string; name: string }> }>
  }>(`/projects/${seed.projectId}/document`)
  const tramontana = doc.pieces.find((p) => p.name === 'Tramontana')!
  const choreography = tramontana.choreographies[0]
  const p = (path: string) => `/projects/${seed.projectId}${path}`
  await editor.call('POST', p('/lock'))
  await editor.call('PUT', p(`/choreographies/${choreography.id}/draft`), { draft: true })
  await editor.call('DELETE', p('/lock'))
  try {
    const athleteContext = await page.context().browser()!.newContext({
      baseURL: test.info().project.use.baseURL,
    })
    const athletePage = await athleteContext.newPage()
    await signIn(athletePage, 'athlete')
    await athletePage.goto(`/projects/${seed.projectId}`)
    await expect(athletePage.getByText('In lavorazione')).toBeVisible()
    await athletePage.getByText('Tramontana', { exact: true }).click()
    await expect(
      athletePage.getByText(/Il brano «Tramontana» è ancora in lavorazione/),
    ).toBeVisible()
    await expect(athletePage.getByText(/Si passa a «Vento di Levante»/)).toBeVisible()
    await athletePage.getByRole('button', { name: 'OK' }).click()
    await expect(athletePage.getByRole('heading', { name: 'Vento di Levante' })).toBeVisible()
    await athleteContext.close()

    // The editor sees the draft, marked as such.
    await editorPage.goto(`/projects/${seed.projectId}`)
    await editorPage.getByText('Tramontana', { exact: true }).first().click()
    await expect(editorPage.getByText('Bozza')).toBeVisible()
  } finally {
    await editor.call('POST', p('/lock'))
    await editor.call('PUT', p(`/choreographies/${choreography.id}/draft`), { draft: false })
    await editor.call('DELETE', p('/lock'))
  }
})
