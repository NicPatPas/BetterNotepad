# Third-party notices

The [MIT license](LICENSE) covers original BetterNotepad code. Third-party components retain their own licenses. Versions below correspond to [package-lock.json](package-lock.json).

## [ace-builds 1.45.2](https://www.npmjs.com/package/ace-builds/v/1.45.2) · BSD-3-Clause

Ace provides the editor, language modes, snippets and themes.

~~~text
Copyright (c) 2010, Ajax.org B.V.
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:
    * Redistributions of source code must retain the above copyright
      notice, this list of conditions and the following disclaimer.
    * Redistributions in binary form must reproduce the above copyright
      notice, this list of conditions and the following disclaimer in the
      documentation and/or other materials provided with the distribution.
    * Neither the name of Ajax.org B.V. nor the
      names of its contributors may be used to endorse or promote products
      derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL AJAX.ORG B.V. BE LIABLE FOR ANY
DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
(INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND
ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
~~~

## [diff 8.0.4](https://www.npmjs.com/package/diff/v/8.0.4) · BSD-3-Clause

jsdiff compares lines in two versions of a document.

~~~text
BSD 3-Clause License

Copyright (c) 2009-2015, Kevin Decker <kpdecker@gmail.com>
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
~~~

## [electron 39.8.10](https://www.npmjs.com/package/electron/v/39.8.10) · MIT

Electron provides the desktop runtime, including Chromium and Node.js.

~~~text
Copyright (c) Electron contributors
Copyright (c) 2013-2020 GitHub Inc.

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
~~~

## Runtime and installation dependencies

The Windows build keeps Electron’s LICENSE and LICENSES.chromium.html at the top level, the Ace license in resources/app/ace and the jsdiff license in resources/app/node_modules/diff. Keep these files with the application. Review the [FFmpeg distribution requirements](https://ffmpeg.org/legal.html) for the actual runtime build before distributing binaries. This document does not replace third-party notices or source distribution obligations.

The packages below support installation and tooling. They are listed separately from the modules copied into the portable app. The lockfile records the resolved integrity hashes.

| Package | Version | Declared license |
| --- | --- | --- |
| @electron/get | 2.0.3 | MIT |
| @sindresorhus/is | 4.6.0 | MIT |
| @szmarczak/http-timer | 4.0.6 | MIT |
| @types/cacheable-request | 6.0.3 | MIT |
| @types/http-cache-semantics | 4.2.0 | MIT |
| @types/keyv | 3.1.4 | MIT |
| @types/node | 22.20.8 | MIT |
| @types/responselike | 1.0.3 | MIT |
| @types/yauzl | 2.10.3 | MIT |
| boolean | 3.2.0 | MIT |
| buffer-crc32 | 0.2.13 | MIT |
| cacheable-lookup | 5.0.4 | MIT |
| cacheable-request | 7.0.4 | MIT |
| clone-response | 1.0.3 | MIT |
| debug | 4.4.3 | MIT |
| decompress-response | 6.0.0 | MIT |
| mimic-response | 3.1.0 | MIT |
| defer-to-connect | 2.0.1 | MIT |
| define-data-property | 1.1.4 | MIT |
| define-properties | 1.2.1 | MIT |
| detect-node | 2.1.0 | MIT |
| end-of-stream | 1.4.5 | MIT |
| env-paths | 2.2.1 | MIT |
| es-define-property | 1.0.1 | MIT |
| es-errors | 1.3.0 | MIT |
| es6-error | 4.1.1 | MIT |
| escape-string-regexp | 4.0.0 | MIT |
| extract-zip | 2.0.1 | BSD-2-Clause |
| fd-slicer | 1.1.0 | MIT |
| fs-extra | 8.1.0 | MIT |
| get-stream | 5.2.0 | MIT |
| global-agent | 3.0.0 | BSD-3-Clause |
| semver | 7.8.6 | ISC |
| globalthis | 1.0.4 | MIT |
| gopd | 1.2.0 | MIT |
| got | 11.8.6 | MIT |
| graceful-fs | 4.2.12 | BlueOak-1.0.0 |
| has-property-descriptors | 1.0.2 | MIT |
| http-cache-semantics | 4.3.0 | BSD-2-Clause |
| http2-wrapper | 1.0.3 | MIT |
| json-buffer | 3.0.1 | MIT |
| json-stringify-safe | 5.0.1 | ISC |
| jsonfile | 4.0.0 | MIT |
| keyv | 4.5.4 | MIT |
| lowercase-keys | 2.0.0 | MIT |
| matcher | 3.0.0 | MIT |
| mimic-response | 1.0.1 | MIT |
| ms | 2.1.3 | MIT |
| normalize-url | 6.1.0 | MIT |
| object-keys | 1.1.1 | MIT |
| once | 1.4.0 | ISC |
| p-cancelable | 2.1.1 | MIT |
| pend | 1.2.0 | MIT |
| progress | 2.0.3 | MIT |
| pump | 3.0.4 | MIT |
| quick-lru | 5.1.1 | MIT |
| resolve-alpn | 1.2.1 | MIT |
| responselike | 2.0.1 | MIT |
| roarr | 2.15.4 | BSD-3-Clause |
| semver | 6.3.2 | ISC |
| semver-compare | 1.0.0 | MIT |
| serialize-error | 7.0.1 | MIT |
| sprintf-js | 1.1.3 | BSD-3-Clause |
| sumchecker | 3.0.1 | Apache-2.0 |
| type-fest | 0.13.1 | (MIT OR CC0-1.0) |
| undici-types | 6.21.0 | MIT |
| universalify | 0.1.2 | MIT |
| wrappy | 1.0.2 | ISC |
| yauzl | 2.10.0 | MIT |
| pe-library | 2.0.3 | MIT |
| resedit | 3.1.1 | MIT |
