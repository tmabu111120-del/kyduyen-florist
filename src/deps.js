// Thư viện bên ngoài (tải từ esm.sh, khoá phiên bản để app không tự đổi).
import { h, render } from 'https://esm.sh/preact@10.24.3';
import { useState, useEffect, useMemo, useRef } from 'https://esm.sh/preact@10.24.3/hooks';
import htm from 'https://esm.sh/htm@3.1.1';
import qrcode from 'https://esm.sh/qrcode-generator@1.4.4';

export const html = htm.bind(h);
export { h, render, useState, useEffect, useMemo, useRef, qrcode };
