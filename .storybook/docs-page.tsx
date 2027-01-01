import {
  ArgTypes,
  Description,
  Heading,
  Stories,
  Title,
  useOf,
} from "@storybook/addon-docs/blocks";

/** Storybook's own page shows the first example twice, and an error-like box for components without options. */
export function DocsPage() {
  const { preparedMeta } = useOf("meta", ["meta"]);
  const hasOptions = Object.keys(preparedMeta.argTypes).length > 0;
  return (
    <>
      <Title />
      <Description />
      <Stories title="Examples" />
      {hasOptions && (
        <>
          <Heading>Options</Heading>
          <ArgTypes />
        </>
      )}
    </>
  );
}
