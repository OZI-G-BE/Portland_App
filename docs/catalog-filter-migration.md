# Catalog Filter URL Migration

The catalog filter URL now uses a typed route segment and a separate query parameter:

```text
/products/manufacturer?name=Jaquar&page=1
/products/category?name=Bathroom%20Sinks&page=1
```

## Why

The previous format encoded both values into one path segment, such as
`/products/manufacturer%3AJaquar`. Its manual `replaceAll` and `decodeURIComponent`
parsing could remove spaces, mishandle colons, and throw or query incorrectly for
malformed URLs.

## Behavior

- The route segment must be `manufacturer` or `category`.
- `name` must be present, a single query value, and non-empty after trimming.
- Spaces, colons, and other URL characters are encoded by the link builders and
  decoded by the framework before the Prisma filter is created.
- Pagination retains both the filter name and the selected page.
- Invalid or incomplete filter URLs return the normal not-found response.

All current catalog links in the header and home page use the new format. Existing
legacy URLs are not generated anymore; bookmarks should be updated to the new form.