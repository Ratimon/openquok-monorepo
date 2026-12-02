/**
 * Single content-script bundle for randomsaas.com — login gate + Random SaaS launch providers.
 */
import { registerDirectoryLaunchProvider } from '../../directory/directory-launch/registerProvider.js';

import './directory-site-gate.js';

registerDirectoryLaunchProvider('randomsaas-free-listing');
registerDirectoryLaunchProvider('randomsaas-premium-listing');