import { appendFile } from 'node:fs/promises'

const { WRITING, GITHUB_OUTPUT, GITHUB_EVENT_NAME, GITHUB_REPOSITORY_OWNER } = process.env
if (!/^[\w-]+\/[\w.-]+$/.test(WRITING)) throw new Error('Expected an owner/repository pair')
const response = await fetch('https://api.github.com/repos/' + WRITING + '/commits/HEAD')
let revision = ''
if (response.ok) {
  revision = (await response.json()).sha
  if (!/^[0-9a-f]{40}$/.test(revision)) throw new Error('Unexpected commit ID')
} else if (![404, 409].includes(response.status)) {
  throw new Error('Could not check writing repository: HTTP ' + response.status)
}
let publish = true
if (GITHUB_EVENT_NAME === 'schedule') {
  publish = false
  if (revision) {
    const previous = await fetch(
      'https://' + GITHUB_REPOSITORY_OWNER + '.github.io/writing-revision.txt',
    )
    publish = !previous.ok || (await previous.text()).trim() !== revision
  }
}
await appendFile(GITHUB_OUTPUT, 'revision=' + revision + '\npublish=' + publish + '\n')
