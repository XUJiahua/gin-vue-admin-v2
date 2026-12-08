FROM mcr.microsoft.com/playwright@sha256:cf0daee9b994042e011bc29f20cdff1a9f682a039b43fcd738f7d8a9d3bcd9d6
# Explicit operator preparation only. No build context, CA, account or test data.
RUN apt-get -o Acquire::http::Proxy=false -o Acquire::https::Proxy=false update \
 && apt-get -o Acquire::http::Proxy=false -o Acquire::https::Proxy=false install -y --no-install-recommends libnss3-tools util-linux \
 && command -v certutil && command -v setpriv \
 && rm -rf /var/lib/apt/lists/*
