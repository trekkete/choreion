import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ADMIN, mockApi, renderApp } from '../../test/utils'

const settings = {
  host: 'smtps.aruba.it',
  port: 465,
  username: 'noreply@example.org',
  hasPassword: true,
  security: 'SSL',
  fromAddress: 'noreply@example.org',
}

describe('AdminSmtpPage', () => {
  it('explains a failed test with the cause and a hint', async () => {
    mockApi({
      'GET /api/auth/me': ADMIN,
      'GET /api/admin/smtp': settings,
      'POST /api/admin/smtp/test': {
        status: 400,
        body: { code: 'mail_unreachable', host: 'smtps.aruba.it', port: 465 },
      },
    })
    renderApp('/admin/smtp', ADMIN)
    await userEvent.type(
      await screen.findByLabelText("Invia un'email di prova a"),
      'me@example.org',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Invia prova' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /smtps\.aruba\.it non risponde sulla porta 465.*587 con STARTTLS/,
    )
  })
})
