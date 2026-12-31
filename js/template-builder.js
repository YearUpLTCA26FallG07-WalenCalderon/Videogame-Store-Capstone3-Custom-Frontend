class TemplateBuilder {
    templates = {};

    async load(names) {
        await Promise.all(names.map(async name => {
            const { data } = await axios.get(`templates/${name}.html`);
            this.templates[name] = data;
        }));
    }

    render(name, data, target) {
        target.innerHTML = Mustache.render(this.templates[name], data);
    }
}

const templateBuilder = new TemplateBuilder();
