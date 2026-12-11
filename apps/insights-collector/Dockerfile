# syntax=docker.io/docker/dockerfile:1
# Build from the repository root:
#   docker build -f apps/insights-collector/Dockerfile .

FROM golang:1.26.12-alpine@sha256:d8fb4fff81351d1107e8cf6e1e542e556dcb78bb55e70631c65813e4a4e685dd AS build
WORKDIR /src
COPY apps/insights-collector/go.mod apps/insights-collector/go.sum ./
RUN go mod download
COPY apps/insights-collector/*.go ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /insights-collector .

# The page catalog comes from the same commit as the website: the static page
# list as-is, plus one slug per published post. A new page or post is counted
# as soon as both images from that commit are deployed.
FROM alpine:3.22@sha256:49340b346798875b5592e5d420241f2f9cfba5f47e62ebb1446a1b34734e898f AS articles
COPY apps/web/content/posts /posts
RUN ls /posts | grep -E '\.mdx?$' | sed -E 's/\.mdx?$//' > /articles.txt

FROM gcr.io/distroless/static-debian12:nonroot@sha256:afa5c872c891853ca7fcf1f12c3edb23f7eeef36189728842dd51042ff57f7ab
COPY --from=build /insights-collector /insights-collector
COPY --from=articles /articles.txt /etc/insights/articles.txt
COPY apps/web/src/lib/insights/site-pages.json /etc/insights/site-pages.json
USER 65532:65532
EXPOSE 8080 8081
ENTRYPOINT ["/insights-collector"]
