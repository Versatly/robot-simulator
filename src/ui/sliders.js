export class Sliders {
    constructor(container, onSliderChange) {
        this.container = container;
        this.onSliderChange = onSliderChange;
        this.init();
    }

    init() {
        this.sliders = [];
        for (let i = 0; i < 3; i++) {
            const sliderId = `joint-slider-${i}`;
            const label = `Joint ${i + 1}`;
            
            const wrapper = document.createElement('div');
            wrapper.classList.add('slider-wrapper');
            
            const labelEl = document.createElement('label');
            labelEl.setAttribute('for', sliderId);
            labelEl.textContent = label;
            
            const sliderEl = document.createElement('input');
            sliderEl.type = 'range';
            sliderEl.id = sliderId;
            sliderEl.min = -180;
            sliderEl.max = 180;
            sliderEl.value = 0;
            sliderEl.step = 1;

            const readout = document.createElement('span');
            readout.textContent = '0%';
            
            wrapper.appendChild(labelEl);
            wrapper.appendChild(sliderEl);
            wrapper.appendChild(readout);
            this.container.appendChild(wrapper);
            
            sliderEl.addEventListener('input', (event) => {
                const value = parseInt(event.target.value);
                const percentage = Math.round(((value + 180) / 360) * 100);
                readout.textContent = `${percentage}%`;
                
                const angle = (value * Math.PI) / 180;
                this.onSliderChange(i, angle);
            });

            this.sliders.push(sliderEl);
        }
    }
    
    update(jointAngles) {
        for(let i=0; i<jointAngles.length; i++) {
            const angle = jointAngles[i];
            const value = (angle * 180) / Math.PI;
            this.sliders[i].value = value;
            
            const percentage = Math.round(((value + 180) / 360) * 100);
            const readout = this.sliders[i].nextElementSibling;
            readout.textContent = `${percentage}%`;
        }
    }
}